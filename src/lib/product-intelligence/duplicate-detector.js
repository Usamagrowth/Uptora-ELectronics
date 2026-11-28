import { getDb } from "../mongodb.js";

/**
 * Duplicate Detection Service
 * Identifies potential duplicate products across the catalogue
 */

/**
 * Check if a product is a duplicate of an existing product
 * @param {Object} product - Normalized product
 * @returns {Promise<Object>} {isDuplicate: boolean, existingProduct?: Object, matchType?: string}
 */
export async function checkDuplicate(product) {
  const db = await getDb();
  
  // Build match criteria
  const matchCriteria = [];
  
  // 1. Exact match by brand + model + category
  if (product.brand && product.model && product.category) {
    const exactMatch = await db.collection("products").findOne({
      brand: { $regex: new RegExp(`^${escapeRegex(product.brand)}$`, "i") },
      $or: [
        { name: { $regex: new RegExp(escapeRegex(product.model), "i") } },
        { "specifications.model": { $regex: new RegExp(escapeRegex(product.model), "i") } },
      ],
      category: { $regex: new RegExp(`^${escapeRegex(product.category)}$`, "i") },
    });
    
    if (exactMatch) {
      return {
        isDuplicate: true,
        existingProduct: exactMatch,
        matchType: "exact_brand_model_category",
        confidence: 0.95,
      };
    }
  }
  
  // 2. Match by external product ID if available
  if (product.externalProductId) {
    const externalIdMatch = await db.collection("products").findOne({
      "specifications.external_id": product.externalProductId,
    });
    
    if (externalIdMatch) {
      return {
        isDuplicate: true,
        existingProduct: externalIdMatch,
        matchType: "external_id",
        confidence: 0.9,
      };
    }
  }
  
  // 3. Fuzzy match by name similarity
  if (product.name) {
    const nameMatch = await db.collection("products").findOne({
      name: { $regex: new RegExp(escapeRegex(product.name.replace(/\s+/g, "\\s+")), "i") },
      category: product.category ? { $regex: new RegExp(`^${escapeRegex(product.category)}$`, "i") } : undefined,
    });
    
    if (nameMatch) {
      // Calculate similarity score
      const similarity = calculateNameSimilarity(product.name, nameMatch.name);
      
      if (similarity > 0.8) {
        return {
          isDuplicate: true,
          existingProduct: nameMatch,
          matchType: "name_similarity",
          confidence: similarity,
        };
      }
    }
  }
  
  // 4. Check in drafts
  const draftMatch = await db.collection("imported_product_drafts").findOne({
    normalizedName: { $regex: new RegExp(escapeRegex(product.name), "i") },
    normalizedBrand: product.brand ? { $regex: new RegExp(escapeRegex(product.brand), "i") } : undefined,
    normalizedCategory: product.category ? { $regex: new RegExp(escapeRegex(product.category), "i") } : undefined,
  });
  
  if (draftMatch) {
    return {
      isDuplicate: true,
      existingProduct: draftMatch,
      matchType: "draft_duplicate",
      confidence: 0.85,
      isDraft: true,
    };
  }
  
  return {
    isDuplicate: false,
    confidence: 0,
  };
}

/**
 * Check for duplicates across multiple products
 * @param {Array<Object>} products - Array of normalized products
 * @returns {Promise<Array<Object>>} Array of duplicate check results
 */
export async function checkDuplicatesBulk(products) {
  const results = [];
  
  for (const product of products) {
    const result = await checkDuplicate(product);
    results.push(result);
  }
  
  return results;
}

/**
 * Calculate name similarity using simple algorithm
 * @param {string} name1
 * @param {string} name2
 * @returns {number} Similarity score (0-1)
 */
function calculateNameSimilarity(name1, name2) {
  const n1 = name1.toLowerCase().replace(/\s+/g, "");
  const n2 = name2.toLowerCase().replace(/\s+/g, "");
  
  if (n1 === n2) return 1;
  
  // Simple character overlap
  const set1 = new Set(n1);
  const set2 = new Set(n2);
  
  const intersection = [...set1].filter(x => set2.has(x)).length;
  const union = new Set([...set1, ...set2]).size;
  
  return intersection / union;
}

/**
 * Escape regex special characters
 */
function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Check for price discrepancies with existing products
 * @param {Object} product - Normalized product
 * @param {Object} existingProduct - Existing product
 * @returns {Object} {hasDiscrepancy: boolean, existingPrice: number, supplierPrice: number, difference: number}
 */
export function checkPriceDiscrepancy(product, existingProduct) {
  if (!product.supplierPrice || !existingProduct.price) {
    return { hasDiscrepancy: false };
  }
  
  const difference = Math.abs(product.supplierPrice - existingProduct.price);
  const percentageDifference = (difference / existingProduct.price) * 100;
  
  // Flag if difference is more than 5%
  const hasDiscrepancy = percentageDifference > 5;
  
  return {
    hasDiscrepancy,
    existingPrice: existingProduct.price,
    supplierPrice: product.supplierPrice,
    difference,
    percentageDifference,
  };
}
