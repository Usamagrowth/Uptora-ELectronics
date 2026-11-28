import { ObjectId } from "mongodb";
import { getDb } from "../mongodb.js";

const SUPPLIER_SOURCES_COLLECTION = "supplier_sources";
const IMPORT_JOBS_COLLECTION = "import_jobs";
const IMPORTED_PRODUCT_DRAFTS_COLLECTION = "imported_product_drafts";
const PRICING_RULES_COLLECTION = "pricing_rules";
const PRICE_HISTORY_COLLECTION = "price_history";
const IMPORT_MAPPING_TEMPLATES_COLLECTION = "import_mapping_templates";

// ============================================
// SUPPLIER SOURCES
// ============================================

export async function createSupplierSource(data) {
  const db = await getDb();
  const doc = {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const result = await db.collection(SUPPLIER_SOURCES_COLLECTION).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getSupplierSources(filters = {}) {
  const db = await getDb();
  const docs = await db.collection(SUPPLIER_SOURCES_COLLECTION).find(filters).sort({ createdAt: -1 }).toArray();
  return docs;
}

export async function getSupplierSourceById(id) {
  const db = await getDb();
  const doc = await db.collection(SUPPLIER_SOURCES_COLLECTION).findOne({ _id: new ObjectId(id) });
  return doc;
}

export async function updateSupplierSource(id, updateData) {
  const db = await getDb();
  const result = await db.collection(SUPPLIER_SOURCES_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...updateData, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function deleteSupplierSource(id) {
  const db = await getDb();
  const result = await db.collection(SUPPLIER_SOURCES_COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
}

export async function bulkDeleteSupplierSources(ids) {
  const db = await getDb();
  const result = await db.collection(SUPPLIER_SOURCES_COLLECTION).deleteMany(
    { _id: { $in: ids.map(id => new ObjectId(id)) } }
  );
  return result.deletedCount;
}

export async function getSupplierSourceStats() {
  const db = await getDb();
  const total = await db.collection(SUPPLIER_SOURCES_COLLECTION).countDocuments();
  const active = await db.collection(SUPPLIER_SOURCES_COLLECTION).countDocuments({ isActive: true });
  const authorized = await db.collection(SUPPLIER_SOURCES_COLLECTION).countDocuments({ permissionStatus: "authorized" });
  return { total, active, authorized };
}

// ============================================
// IMPORT JOBS
// ============================================

export async function createImportJob(data) {
  const db = await getDb();
  const doc = {
    ...data,
    status: "pending",
    progress: 0,
    discoveredCount: 0,
    draftCount: 0,
    duplicateCount: 0,
    failedCount: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const result = await db.collection(IMPORT_JOBS_COLLECTION).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getImportJobs(filters = {}, options = {}) {
  const db = await getDb();
  const { limit = 50, skip = 0 } = options;
  const docs = await db.collection(IMPORT_JOBS_COLLECTION)
    .find(filters)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .toArray();
  const total = await db.collection(IMPORT_JOBS_COLLECTION).countDocuments(filters);
  return { jobs: docs, total, limit, skip };
}

export async function getImportJobById(id) {
  const db = await getDb();
  const doc = await db.collection(IMPORT_JOBS_COLLECTION).findOne({ _id: new ObjectId(id) });
  return doc;
}

export async function updateImportJob(id, updateData) {
  const db = await getDb();
  const result = await db.collection(IMPORT_JOBS_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...updateData, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function updateImportJobProgress(id, progress, currentStep) {
  const db = await getDb();
  const result = await db.collection(IMPORT_JOBS_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { progress, currentStep, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function failImportJob(id, errorDetails) {
  const db = await getDb();
  const result = await db.collection(IMPORT_JOBS_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status: "failed", errorDetails, completedAt: new Date(), updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function completeImportJob(id) {
  const db = await getDb();
  const result = await db.collection(IMPORT_JOBS_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { status: "completed", progress: 100, completedAt: new Date(), updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function deleteImportJob(id) {
  const db = await getDb();
  const result = await db.collection(IMPORT_JOBS_COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
}

export async function bulkDeleteImportJobs(ids) {
  const db = await getDb();
  const result = await db.collection(IMPORT_JOBS_COLLECTION).deleteMany(
    { _id: { $in: ids.map(id => new ObjectId(id)) } }
  );
  return result.deletedCount;
}

export async function getImportJobStats() {
  const db = await getDb();
  const total = await db.collection(IMPORT_JOBS_COLLECTION).countDocuments();
  const completed = await db.collection(IMPORT_JOBS_COLLECTION).countDocuments({ status: "completed" });
  const failed = await db.collection(IMPORT_JOBS_COLLECTION).countDocuments({ status: "failed" });
  const inProgress = await db.collection(IMPORT_JOBS_COLLECTION).countDocuments({ 
    status: { $in: ["initializing", "validating", "extracting", "normalizing", "checking_duplicates", "generating_descriptions", "calculating_prices", "preparing_drafts"] }
  });
  
  // Aggregate counts
  const aggregation = await db.collection(IMPORT_JOBS_COLLECTION).aggregate([
    {
      $group: {
        _id: null,
        totalDiscovered: { $sum: "$discoveredCount" },
        totalDrafts: { $sum: "$draftCount" },
        totalDuplicates: { $sum: "$duplicateCount" },
        totalFailed: { $sum: "$failedCount" },
      },
    },
  ]).toArray();
  
  const stats = aggregation[0] || { totalDiscovered: 0, totalDrafts: 0, totalDuplicates: 0, totalFailed: 0 };
  
  // Latest successful import
  const latestSuccess = await db.collection(IMPORT_JOBS_COLLECTION)
    .find({ status: "completed" })
    .sort({ completedAt: -1 })
    .limit(1)
    .toArray();
  
  // Latest failed import
  const latestFailed = await db.collection(IMPORT_JOBS_COLLECTION)
    .find({ status: "failed" })
    .sort({ completedAt: -1 })
    .limit(1)
    .toArray();
  
  return {
    total,
    completed,
    failed,
    inProgress,
    ...stats,
    latestSuccessfulImport: latestSuccess[0]?.completedAt || null,
    latestFailedImport: latestFailed[0]?.completedAt || null,
  };
}

// ============================================
// IMPORTED PRODUCT DRAFTS
// ============================================

export async function createProductDraft(data) {
  const db = await getDb();
  const doc = {
    ...data,
    reviewStatus: "pending_review",
    verificationStatus: "pending",
    confidenceScore: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const result = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getProductDrafts(filters = {}, options = {}) {
  const db = await getDb();
  const { limit = 50, skip = 0, sortBy = "createdAt", sortOrder = "desc" } = options;
  
  const sort = {};
  sort[sortBy] = sortOrder === "desc" ? -1 : 1;
  
  const docs = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION)
    .find(filters)
    .sort(sort)
    .skip(skip)
    .limit(limit)
    .toArray();
  const total = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments(filters);
  return { drafts: docs, total, limit, skip };
}

export async function getProductDraftById(id) {
  const db = await getDb();
  const doc = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).findOne({ _id: new ObjectId(id) });
  return doc;
}

export async function updateProductDraft(id, updateData) {
  const db = await getDb();
  const result = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...updateData, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function bulkUpdateProductDraftStatus(ids, reviewStatus) {
  const db = await getDb();
  const result = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).updateMany(
    { _id: { $in: ids.map(id => new ObjectId(id)) } },
    { $set: { reviewStatus, updatedAt: new Date() } }
  );
  return result;
}

export async function deleteProductDraft(id) {
  const db = await getDb();
  const result = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
}

export async function bulkDeleteProductDrafts(ids) {
  const db = await getDb();
  const result = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).deleteMany(
    { _id: { $in: ids.map(id => new ObjectId(id)) } }
  );
  return result.deletedCount;
}

export async function getProductDraftStats() {
  const db = await getDb();
  const total = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments();
  const pendingReview = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({ reviewStatus: "pending_review" });
  const readyForVerification = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({ reviewStatus: "ready_for_verification" });
  const approved = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({ reviewStatus: "approved" });
  const published = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({ reviewStatus: "published" });
  const rejected = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({ reviewStatus: "rejected" });
  const archived = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({ reviewStatus: "archived" });
  
  // Missing information
  const missingInfo = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({
    missingInformation: { $exists: true, $ne: [] }
  });
  
  // Duplicates
  const duplicates = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({
    existingProductId: { $exists: true, $ne: null }
  });
  
  // Price required
  const priceRequired = await db.collection(IMPORTED_PRODUCT_DRAFTS_COLLECTION).countDocuments({
    $or: [
      { supplierPrice: null },
      { supplierPrice: { $exists: false } }
    ]
  });
  
  return {
    total,
    pendingReview,
    readyForVerification,
    approved,
    published,
    rejected,
    archived,
    missingInfo,
    duplicates,
    priceRequired,
  };
}

// ============================================
// PRICING RULES
// ============================================

export async function createPricingRule(data) {
  const db = await getDb();
  const doc = {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const result = await db.collection(PRICING_RULES_COLLECTION).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getPricingRules(filters = {}) {
  const db = await getDb();
  const docs = await db.collection(PRICING_RULES_COLLECTION).find(filters).sort({ category: 1 }).toArray();
  return docs;
}

export async function getPricingRuleById(id) {
  const db = await getDb();
  const doc = await db.collection(PRICING_RULES_COLLECTION).findOne({ _id: new ObjectId(id) });
  return doc;
}

export async function getPricingRuleForCategory(category) {
  const db = await getDb();
  const doc = await db.collection(PRICING_RULES_COLLECTION).findOne({ 
    category,
    isActive: true,
  });
  return doc;
}

export async function updatePricingRule(id, updateData) {
  const db = await getDb();
  const result = await db.collection(PRICING_RULES_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...updateData, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function deletePricingRule(id) {
  const db = await getDb();
  const result = await db.collection(PRICING_RULES_COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
}

// ============================================
// PRICE HISTORY
// ============================================

export async function createPriceHistory(data) {
  const db = await getDb();
  const doc = {
    ...data,
    createdAt: new Date(),
  };
  const result = await db.collection(PRICE_HISTORY_COLLECTION).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getPriceHistory(productId, limit = 20) {
  const db = await getDb();
  const docs = await db.collection(PRICE_HISTORY_COLLECTION)
    .find({ productId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .toArray();
  return docs;
}

// ============================================
// IMPORT MAPPING TEMPLATES
// ============================================

export async function createImportMappingTemplate(data) {
  const db = await getDb();
  const doc = {
    ...data,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  const result = await db.collection(IMPORT_MAPPING_TEMPLATES_COLLECTION).insertOne(doc);
  return { _id: result.insertedId, ...doc };
}

export async function getImportMappingTemplates(filters = {}) {
  const db = await getDb();
  const docs = await db.collection(IMPORT_MAPPING_TEMPLATES_COLLECTION).find(filters).sort({ createdAt: -1 }).toArray();
  return docs;
}

export async function getImportMappingTemplateById(id) {
  const db = await getDb();
  const doc = await db.collection(IMPORT_MAPPING_TEMPLATES_COLLECTION).findOne({ _id: new ObjectId(id) });
  return doc;
}

export async function getImportMappingTemplateForSupplier(supplierId, importMethod) {
  const db = await getDb();
  const doc = await db.collection(IMPORT_MAPPING_TEMPLATES_COLLECTION).findOne({
    supplierSource: new ObjectId(supplierId),
    importMethod,
    isActive: true,
  });
  return doc;
}

export async function updateImportMappingTemplate(id, updateData) {
  const db = await getDb();
  const result = await db.collection(IMPORT_MAPPING_TEMPLATES_COLLECTION).findOneAndUpdate(
    { _id: new ObjectId(id) },
    { $set: { ...updateData, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
  return result;
}

export async function deleteImportMappingTemplate(id) {
  const db = await getDb();
  const result = await db.collection(IMPORT_MAPPING_TEMPLATES_COLLECTION).deleteOne({ _id: new ObjectId(id) });
  return result.deletedCount > 0;
}
