import mongoose from "mongoose";

const ImportedProductDraftSchema = new mongoose.Schema(
  {
    // Supplier reference
    supplierSource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierSource",
      required: true,
    },
    
    // Import job reference
    importJob: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ImportJob",
      required: true,
    },
    
    // Original source information
    originalSourceUrl: {
      type: String,
      trim: true,
    },
    
    externalProductId: {
      type: String,
      trim: true,
    },
    
    // Normalized product data
    normalizedName: {
      type: String,
      trim: true,
    },
    
    normalizedBrand: {
      type: String,
      trim: true,
    },
    
    normalizedModel: {
      type: String,
      trim: true,
    },
    
    normalizedCategory: {
      type: String,
      trim: true,
    },
    
    normalizedSubcategory: {
      type: String,
      trim: true,
    },
    
    // Complete normalized product data for comparison
    normalizedProductData: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    
    // Pricing
    supplierPrice: {
      type: Number,
      default: null,
    },
    
    supplierCurrency: {
      type: String,
      default: "NGN",
    },
    
    priceRetrievalDate: {
      type: Date,
      default: null,
    },
    
    suggestedSellingPrice: {
      type: Number,
      default: null,
    },
    
    estimatedTotalVariableCost: {
      type: Number,
      default: null,
    },
    
    estimatedGrossProfit: {
      type: Number,
      default: null,
    },
    
    estimatedContribution: {
      type: Number,
      default: null,
    },
    
    pricingCalculationDetails: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    
    // Specifications
    specifications: {
      type: Map,
      of: String,
      default: {},
    },
    
    // Dimensions
    dimensions: {
      type: {
        length: Number,
        width: Number,
        height: Number,
        weight: Number,
        unit: { type: String, default: "cm" },
      },
      default: {},
    },
    
    // Capacity
    capacity: {
      type: String,
      trim: true,
    },
    
    // Compatibility
    compatibility: {
      type: [String],
      default: [],
    },
    
    // Energy information
    energyInfo: {
      type: {
        powerConsumption: String,
        voltage: String,
        frequency: String,
        energyRating: String,
      },
      default: {},
    },
    
    // Warranty
    warranty: {
      type: String,
      trim: true,
    },
    
    // Manufacturer or supplier reference
    manufacturerRef: {
      type: String,
      trim: true,
    },
    
    // Condition
    condition: {
      type: String,
      enum: ["new", "refurbished", "used", "unknown"],
      default: "unknown",
    },
    
    // Availability
    availability: {
      type: String,
      enum: ["in_stock", "out_of_stock", "on_request", "unknown"],
      default: "unknown",
    },
    
    // Image references
    mainImageRef: {
      type: String,
      trim: true,
    },
    
    additionalImageRefs: {
      type: [String],
      default: [],
    },
    
    originalImageSource: {
      type: String,
      trim: true,
    },
    
    imagePermissionStatus: {
      type: String,
      enum: ["authorized", "pending", "denied", "unknown"],
      default: "unknown",
    },
    
    // AI-generated content
    aiGeneratedTitle: {
      type: String,
      trim: true,
    },
    
    aiGeneratedShortDescription: {
      type: String,
      trim: true,
    },
    
    aiGeneratedFullDescription: {
      type: String,
      trim: true,
    },
    
    aiGeneratedSellingPoints: {
      type: [String],
      default: [],
    },
    
    aiGeneratedSpecs: {
      type: Map,
      of: String,
      default: {},
    },
    
    seoTitle: {
      type: String,
      trim: true,
    },
    
    metaDescription: {
      type: String,
      trim: true,
    },
    
    suggestedKeywords: {
      type: [String],
      default: [],
    },
    
    imageAltText: {
      type: String,
      trim: true,
    },
    
    // AI processing status
    aiStatus: {
      type: String,
      enum: ["not_attempted", "not_configured", "in_progress", "completed", "failed"],
      default: "not_attempted",
    },
    
    aiWarnings: {
      type: [String],
      default: [],
    },
    
    // Price processing status
    priceStatus: {
      type: String,
      enum: ["not_calculated", "price_missing", "calculated", "calculation_failed"],
      default: "not_calculated",
    },
    
    priceWarnings: {
      type: [String],
      default: [],
    },
    
    // Verification status
    verificationStatus: {
      type: String,
      enum: ["pending", "verification_required", "ready_for_review", "verified", "flagged", "failed"],
      default: "pending",
    },
    
    needsVerification: {
      type: Boolean,
      default: false,
    },
    
    // Review status
    reviewStatus: {
      type: String,
      enum: ["pending_review", "ready_for_verification", "approved", "rejected", "archived", "published"],
      default: "pending_review",
    },
    
    // Extraction warnings
    extractionWarnings: {
      type: [String],
      default: [],
    },
    
    // Missing information flags
    missingInformation: {
      type: [String],
      default: [],
    },
    
    // Conflicting information
    conflictingInformation: {
      type: [String],
      default: [],
    },
    
    // Confidence score
    confidenceScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    
    // Existing product match (if duplicate detected)
    existingProductId: {
      type: Number,
      default: null,
    },
    
    // Last checked date
    lastCheckedDate: {
      type: Date,
      default: null,
    },
    
    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now,
    },
    
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
ImportedProductDraftSchema.index({ supplierSource: 1 });
ImportedProductDraftSchema.index({ importJob: 1 });
ImportedProductDraftSchema.index({ reviewStatus: 1 });
ImportedProductDraftSchema.index({ verificationStatus: 1 });
ImportedProductDraftSchema.index({ normalizedCategory: 1 });
ImportedProductDraftSchema.index({ existingProductId: 1 });
ImportedProductDraftSchema.index({ createdAt: -1 });

// Update timestamp before save
ImportedProductDraftSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

const ImportedProductDraft = mongoose.models.ImportedProductDraft || mongoose.model("ImportedProductDraft", ImportedProductDraftSchema);

export default ImportedProductDraft;
