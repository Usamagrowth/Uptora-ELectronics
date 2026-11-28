import { getPricingRuleForCategory } from "../db/product-intelligence.js";
import { getDb } from "../mongodb.js";

/**
 * Pricing Engine
 * Calculates suggested selling prices based on configurable rules
 */

/**
 * Calculate suggested selling price for a product
 * @param {Object} product - Product with supplier price
 * @param {string} category - Product category
 * @returns {Promise<Object>} Pricing calculation result
 */
export async function calculatePrice(product, category) {
  const result = {
    supplierPrice: product.supplierPrice,
    currency: product.supplierCurrency || "NGN",
    suggestedSellingPrice: null,
    estimatedTotalVariableCost: 0,
    estimatedGrossProfit: 0,
    estimatedContribution: 0,
    calculationDetails: {},
    warnings: [],
  };

  // Check if supplier price is available
  if (!product.supplierPrice || product.supplierPrice <= 0) {
    result.warnings.push("Supplier price not available or invalid");
    result.suggestedSellingPrice = null;
    return result;
  }

  // Get pricing rule for category
  const pricingRule = await getPricingRuleForCategory(category);

  if (!pricingRule) {
    result.warnings.push(`No pricing rule found for category: ${category}`);
    result.suggestedSellingPrice = null;
    return result;
  }

  if (!pricingRule.isActive) {
    result.warnings.push(`Pricing rule for ${category} is not active`);
    result.suggestedSellingPrice = null;
    return result;
  }

  // Calculate based on markup type
  let sellingPrice;

  switch (pricingRule.markupType) {
    case "percentage":
      sellingPrice = calculatePercentageMarkup(
        product.supplierPrice,
        pricingRule.markupValue
      );
      break;

    case "fixed":
      sellingPrice = calculateFixedMarkup(
        product.supplierPrice,
        pricingRule.markupValue
      );
      break;

    case "manual":
      result.warnings.push("Manual pricing - requires administrator input");
      result.suggestedSellingPrice = null;
      return result;

    default:
      result.warnings.push(`Unknown markup type: ${pricingRule.markupType}`);
      result.suggestedSellingPrice = null;
      return result;
  }

  // Add additional costs
  const additionalCosts = pricingRule.additionalCosts || {};
  const totalAdditionalCosts = 
    (additionalCosts.deliveryCost || 0) +
    (additionalCosts.paymentProcessingFee || 0) +
    (additionalCosts.packagingCost || 0) +
    (additionalCosts.otherCosts || 0);

  const variableCost = product.supplierPrice + totalAdditionalCosts;

  // Check minimum profit amount
  const grossProfit = sellingPrice - variableCost;
  if (pricingRule.minimumProfitAmount && grossProfit < pricingRule.minimumProfitAmount) {
    sellingPrice = variableCost + pricingRule.minimumProfitAmount;
  }

  // Check minimum profit margin
  if (pricingRule.minimumProfitMargin > 0) {
    const profitMargin = (grossProfit / sellingPrice) * 100;
    if (profitMargin < pricingRule.minimumProfitMargin) {
      sellingPrice = variableCost / (1 - pricingRule.minimumProfitMargin / 100);
    }
  }

  // Apply rounding
  if (pricingRule.roundingConfig?.enabled) {
    sellingPrice = applyRounding(
      sellingPrice,
      pricingRule.roundingConfig.precision,
      pricingRule.roundingConfig.method
    );
  }

  // Calculate final metrics
  const finalGrossProfit = sellingPrice - variableCost;
  const finalContribution = finalGrossProfit - totalAdditionalCosts;

  result.suggestedSellingPrice = sellingPrice;
  result.estimatedTotalVariableCost = variableCost;
  result.estimatedGrossProfit = finalGrossProfit;
  result.estimatedContribution = finalContribution;
  result.calculationDetails = {
    markupType: pricingRule.markupType,
    markupValue: pricingRule.markupValue,
    additionalCosts,
    minimumProfitAmount: pricingRule.minimumProfitAmount,
    minimumProfitMargin: pricingRule.minimumProfitMargin,
    rounding: pricingRule.roundingConfig,
  };

  return result;
}

/**
 * Calculate percentage markup
 */
function calculatePercentageMarkup(cost, percentage) {
  return cost * (1 + percentage / 100);
}

/**
 * Calculate fixed markup
 */
function calculateFixedMarkup(cost, fixedAmount) {
  return cost + fixedAmount;
}

/**
 * Apply rounding to price
 */
function applyRounding(price, precision, method) {
  const multiplier = Math.pow(10, precision);
  const rounded = Math.round(price * multiplier) / multiplier;

  switch (method) {
    case "ceil":
      return Math.ceil(price * multiplier) / multiplier;
    case "floor":
      return Math.floor(price * multiplier) / multiplier;
    case "round":
    default:
      return rounded;
  }
}

/**
 * Check if existing product price should be protected
 * @param {number} existingPrice - Current approved price
 * @param {string} category - Product category
 * @returns {boolean} True if price should be protected
 */
export async function shouldProtectPrice(existingPrice, category) {
  // Protect smartphones and laptops regardless of category
  const db = await getDb();
  const product = await db.collection("products").findOne({ price: existingPrice });
  
  if (product) {
    const categoryName = product.category?.toLowerCase() || "";
    if (categoryName.includes("smartphone") || categoryName.includes("phone") || 
        categoryName.includes("laptop") || categoryName.includes("computer")) {
      return true;
    }
  }

  return false;
}

/**
 * Calculate price discrepancy warning
 * @param {number} existingPrice - Current approved price
 * @param {number} supplierPrice - New supplier price
 * @returns {Object} Discrepancy details
 */
export function calculatePriceDiscrepancy(existingPrice, supplierPrice) {
  if (!existingPrice || !supplierPrice) {
    return { hasDiscrepancy: false };
  }

  const difference = Math.abs(existingPrice - supplierPrice);
  const percentageDifference = (difference / existingPrice) * 100;

  return {
    hasDiscrepancy: percentageDifference > 5,
    existingPrice,
    supplierPrice,
    difference,
    percentageDifference,
    warning: percentageDifference > 5 
      ? `Price discrepancy: ${percentageDifference.toFixed(1)}% difference between existing (₦${existingPrice.toLocaleString()}) and supplier (₦${supplierPrice.toLocaleString()})`
      : null,
  };
}

/**
 * Bulk calculate prices for multiple products
 * @param {Array<Object>} products - Array of products
 * @returns {Promise<Array<Object>>} Array of pricing results
 */
export async function calculatePricesBulk(products) {
  const results = [];

  for (const product of products) {
    const category = product.category || product.normalizedCategory;
    const result = await calculatePrice(product, category);
    results.push(result);
  }

  return results;
}
