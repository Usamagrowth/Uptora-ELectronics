import CategoryPageAdapter from "./adapters/category-page-adapter.js";
import ProductPageAdapter from "./adapters/product-page-adapter.js";
import CSVAdapter from "./adapters/csv-adapter.js";
import ExcelAdapter from "./adapters/excel-adapter.js";
import JSONFeedAdapter from "./adapters/json-feed-adapter.js";
import XMLFeedAdapter from "./adapters/xml-feed-adapter.js";
import SupplierAPIAdapter from "./adapters/supplier-api-adapter.js";
import { checkDuplicate, checkDuplicatesBulk, checkPriceDiscrepancy } from "./duplicate-detector.js";
import { validateNormalizedProduct } from "./normalizer.js";
import { enrichProduct, isAIConfigured } from "./ai-enrichment.js";
import { calculatePrice } from "./pricing-engine.js";
import { 
  createImportJob, 
  updateImportJob, 
  updateImportJobProgress, 
  failImportJob, 
  completeImportJob,
  createProductDraft,
  getProductDrafts,
  updateProductDraft,
  getImportJobById,
} from "../db/product-intelligence.js";
import { getDb } from "../mongodb.js";

/**
 * Unified Import Engine
 * Orchestrates the complete import pipeline across all adapters
 */

const ADAPTERS = {
  category_page: CategoryPageAdapter,
  product_page: ProductPageAdapter,
  csv: CSVAdapter,
  excel: ExcelAdapter,
  json_feed: JSONFeedAdapter,
  xml_feed: XMLFeedAdapter,
  api: SupplierAPIAdapter,
};

/**
 * Run import job asynchronously
 * @param {Object} importConfig - Import configuration
 * @returns {Promise<Object>} Import job result
 */
export async function runImportJob(importConfig) {
  const {
    supplierSourceId,
    importMethod,
    sourceReference,
    category,
    subcategory,
    productLimit = 15,
    fieldMapping = {},
    specMapping = {},
    categoryMapping = {},
    approvedDomains = [],
    extractionConfig = {},
    authConfig = {},
    headers = {},
    pagination = {},
    productsPath = "products",
    createdBy,
    fileContent,
    fileBuffer,
    fileType,
  } = importConfig;

  // Create import job
  const job = await createImportJob({
    supplierSource: supplierSourceId,
    importMethod,
    sourceReference,
    category,
    subcategory,
    requestedLimit: productLimit,
    createdBy,
  });

  try {
    // Update job status
    await updateImportJob(job._id, { status: "initializing", startedAt: new Date() });
    await updateImportJobProgress(job._id, 5, "Initializing import");

    // Get adapter
    const AdapterClass = ADAPTERS[importMethod];
    if (!AdapterClass) {
      throw new Error(`Unsupported import method: ${importMethod}`);
    }

    // Initialize adapter
    const adapter = new AdapterClass({
      sourceReference,
      sourceType: importMethod,
      category,
      subcategory,
      productLimit,
      fieldMapping,
      specMapping,
      categoryMapping,
      approvedDomains,
      extractionConfig,
      authConfig,
      headers,
      pagination,
      productsPath,
      fileContent,
      fileBuffer,
      fileType,
    });

    // Validate source
    await updateImportJobProgress(job._id, 10, "Validating source");
    const validation = await adapter.validateSource();
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Extract data
    await updateImportJobProgress(job._id, 20, "Extracting product data");
    const rawData = await adapter.extractData();
    
    if (rawData.length === 0) {
      await updateImportJob(job._id, { 
        discoveredCount: 0, 
        status: "completed",
        completedAt: new Date(),
      });
      return { success: true, job, message: "No products found" };
    }

    await updateImportJob(job._id, { discoveredCount: rawData.length });
    await updateImportJobProgress(job._id, 40, "Normalizing data");

    // Normalize data
    const normalizedData = await adapter.normalizeData(rawData);
    
    // Validate normalized products
    const validProducts = [];
    const invalidProducts = [];
    
    for (const product of normalizedData) {
      const validation = validateNormalizedProduct(product);
      if (validation.valid) {
        // Add validation warnings to product for tracking
        product.validationWarnings = validation.warnings || [];
        validProducts.push(product);
      } else {
        invalidProducts.push({ product, errors: validation.missingFields, warnings: validation.warnings });
      }
    }

    await updateImportJobProgress(job._id, 50, "Checking for duplicates");

    // Check for duplicates
    const duplicateChecks = await checkDuplicatesBulk(validProducts);
    
    let draftCount = 0;
    let duplicateCount = 0;
    let failedCount = 0;
    let needsVerificationCount = 0;

    // Process products with AI enrichment and price calculation
    await updateImportJobProgress(job._id, 60, "Enriching product data and calculating prices");
    
    const processedProducts = [];
    for (let i = 0; i < validProducts.length; i++) {
      const product = validProducts[i];
      const duplicateCheck = duplicateChecks[i];

      if (duplicateCheck.isDuplicate) {
        duplicateCount++;
        
        // Check for price discrepancy if existing product
        if (!duplicateCheck.isDraft && duplicateCheck.existingProduct) {
          const priceCheck = checkPriceDiscrepancy(product, duplicateCheck.existingProduct);
          if (priceCheck.hasDiscrepancy) {
            // Still create draft but flag for review
            product.existingProductId = duplicateCheck.existingProduct.id;
            product.priceDiscrepancy = priceCheck;
          }
        }
        continue;
      }

      // AI Enrichment (if configured)
      let enrichedProduct = { ...product };
      let aiStatus = "not_attempted";
      let aiWarnings = [];
      
      if (isAIConfigured()) {
        try {
          enrichedProduct = await enrichProduct(product);
          aiStatus = "completed";
        } catch (error) {
          aiStatus = "failed";
          aiWarnings.push(`AI enrichment failed: ${error.message}`);
          console.error(`AI enrichment failed for product ${product.name}:`, error);
        }
      } else {
        aiStatus = "not_configured";
        aiWarnings.push("AI not configured - using fallback generators");
      }

      // Price Calculation
      let pricingResult = { suggestedSellingPrice: null, warnings: [] };
      let priceStatus = "not_calculated";
      
      if (product.supplierPrice && product.supplierPrice > 0) {
        try {
          pricingResult = await calculatePrice(product, product.category);
          priceStatus = pricingResult.suggestedSellingPrice ? "calculated" : "calculation_failed";
        } catch (error) {
          priceStatus = "calculation_failed";
          pricingResult.warnings.push(`Price calculation failed: ${error.message}`);
        }
      } else {
        priceStatus = "price_missing";
        pricingResult.warnings.push("Supplier price not available");
      }

      // Identify missing information
      const missingInfo = [];
      if (!product.name || product.name.trim() === "") missingInfo.push("name");
      if (!product.brand || product.brand.trim() === "") missingInfo.push("brand");
      if (!product.model || product.model.trim() === "") missingInfo.push("model");
      if (!product.supplierPrice || product.supplierPrice <= 0) missingInfo.push("supplier_price");
      if (!product.mainImageRef || product.mainImageRef.trim() === "") missingInfo.push("image");
      if (!product.description || product.description.trim() === "") missingInfo.push("description");
      if (!product.specifications || Object.keys(product.specifications).length === 0) missingInfo.push("specifications");

      if (missingInfo.length > 0) {
        needsVerificationCount++;
      }

      processedProducts.push({
        ...enrichedProduct,
        pricingResult,
        priceStatus,
        aiStatus,
        aiWarnings,
        missingInformation: missingInfo,
        needsVerification: missingInfo.length > 0,
      });
    }

    // Create drafts for processed products
    await updateImportJobProgress(job._id, 80, "Creating product drafts");
    
    for (const product of processedProducts) {
      const draftData = {
        supplierSource: supplierSourceId,
        importJob: job._id,
        originalSourceUrl: product.originalSourceUrl,
        externalProductId: product.externalProductId,
        normalizedName: product.name,
        normalizedBrand: product.brand,
        normalizedModel: product.model,
        normalizedCategory: product.category,
        normalizedSubcategory: product.subcategory,
        supplierPrice: product.supplierPrice,
        supplierCurrency: product.supplierCurrency,
        priceRetrievalDate: product.priceRetrievalDate,
        specifications: product.specifications,
        dimensions: product.dimensions,
        capacity: product.capacity,
        compatibility: product.compatibility,
        energyInfo: product.energyInfo,
        warranty: product.warranty,
        manufacturerRef: product.manufacturerRef,
        condition: product.condition,
        availability: product.availability,
        mainImageRef: product.mainImageRef,
        additionalImageRefs: product.additionalImageRefs,
        originalImageSource: product.mainImageRef,
        missingInformation: product.missingInformation,
        extractionWarnings: adapter.warnings,
        confidenceScore: calculateConfidenceScore(product),
        // AI enrichment data
        aiGeneratedTitle: product.aiGeneratedTitle,
        aiGeneratedShortDescription: product.aiGeneratedShortDescription,
        aiGeneratedFullDescription: product.aiGeneratedFullDescription,
        aiGeneratedSellingPoints: product.aiGeneratedSellingPoints,
        seoTitle: product.seoTitle,
        metaDescription: product.metaDescription,
        suggestedKeywords: product.suggestedKeywords,
        imageAltText: product.imageAltText,
        aiStatus: product.aiStatus,
        aiWarnings: product.aiWarnings,
        // Pricing data
        suggestedSellingPrice: product.pricingResult.suggestedSellingPrice,
        estimatedTotalVariableCost: product.pricingResult.estimatedTotalVariableCost,
        estimatedGrossProfit: product.pricingResult.estimatedGrossProfit,
        estimatedContribution: product.pricingResult.estimatedContribution,
        pricingCalculationDetails: product.pricingResult.calculationDetails,
        priceStatus: product.priceStatus,
        priceWarnings: product.pricingResult.warnings,
        // Verification status
        needsVerification: product.needsVerification,
        verificationStatus: product.needsVerification ? "verification_required" : "ready_for_review",
        // Store the complete normalized product data for easy comparison
        normalizedProductData: product,
      };

      await createProductDraft(draftData);
      draftCount++;
    }

    failedCount = invalidProducts.length;

    // Update job with final status
    await updateImportJob(job._id, {
      draftCount,
      duplicateCount,
      failedCount,
      needsVerificationCount,
      status: "completed",
      completedAt: new Date(),
    });

    return {
      success: true,
      job,
      discovered: rawData.length,
      drafts: draftCount,
      duplicates: duplicateCount,
      failed: failedCount,
      needsVerification: needsVerificationCount,
    };

  } catch (error) {
    await failImportJob(job._id, {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    
    return {
      success: false,
      job,
      error: error.message,
    };
  }
}

/**
 * Calculate confidence score for a product
 * @param {Object} product - Normalized product
 * @returns {number} Confidence score (0-100)
 */
function calculateConfidenceScore(product) {
  let score = 0;
  const maxScore = 100;

  // Name presence (20 points)
  if (product.name && product.name.length > 5) score += 20;

  // Brand presence (15 points)
  if (product.brand) score += 15;

  // Model presence (10 points)
  if (product.model) score += 10;

  // Category presence (10 points)
  if (product.category) score += 10;

  // Price presence (15 points)
  if (product.supplierPrice) score += 15;

  // Image presence (10 points)
  if (product.mainImageRef) score += 10;

  // Description presence (10 points)
  if (product.fullDescription && product.fullDescription.length > 50) score += 10;

  // Specifications presence (10 points)
  if (product.specifications && Object.keys(product.specifications).length > 0) score += 10;

  return Math.min(score, maxScore);
}

/**
 * Get import job status
 * @param {string} jobId - Import job ID
 * @returns {Promise<Object>} Job status
 */
export async function getImportJobStatus(jobId) {
  return await getImportJobById(jobId);
}

/**
 * Cancel import job
 * @param {string} jobId - Import job ID
 * @returns {Promise<Object>} Updated job
 */
export async function cancelImportJob(jobId) {
  return await updateImportJob(jobId, { status: "cancelled", completedAt: new Date() });
}

/**
 * Retry failed import job
 * @param {string} jobId - Import job ID
 * @returns {Promise<Object>} New import job result
 */
export async function retryImportJob(jobId) {
  const job = await getImportJobById(jobId);
  
  if (!job) {
    throw new Error("Import job not found");
  }

  if (job.status !== "failed") {
    throw new Error("Only failed jobs can be retried");
  }

  // Create new job with same configuration
  const newJob = await createImportJob({
    supplierSource: job.supplierSource,
    importMethod: job.importMethod,
    sourceReference: job.sourceReference,
    category: job.category,
    subcategory: job.subcategory,
    requestedLimit: job.requestedLimit,
    createdBy: job.createdBy,
  });

  // Run import with original config
  // Note: In a real implementation, you'd need to reconstruct the full config
  // For now, this is a placeholder
  
  return newJob;
}
