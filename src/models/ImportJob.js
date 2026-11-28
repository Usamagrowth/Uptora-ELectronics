import mongoose from "mongoose";

const ImportJobSchema = new mongoose.Schema(
  {
    // Supplier reference
    supplierSource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierSource",
      required: true,
    },
    
    // Import method
    importMethod: {
      type: String,
      enum: ["category_page", "product_page", "csv", "excel", "json_feed", "xml_feed", "api"],
      required: true,
    },
    
    // Source reference (URL, file path, feed URL, etc.)
    sourceReference: {
      type: String,
      required: true,
    },
    
    // Category for this import
    category: {
      type: String,
      trim: true,
    },
    
    // Subcategory for this import
    subcategory: {
      type: String,
      trim: true,
    },
    
    // Requested product limit
    requestedLimit: {
      type: Number,
      default: 15,
    },
    
    // Job status
    status: {
      type: String,
      enum: ["pending", "initializing", "validating", "extracting", "normalizing", "checking_duplicates", "generating_descriptions", "calculating_prices", "preparing_drafts", "completed", "failed", "cancelled"],
      default: "pending",
    },
    
    // Progress tracking
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    
    currentStep: {
      type: String,
      trim: true,
    },
    
    // Counters
    discoveredCount: {
      type: Number,
      default: 0,
    },
    
    draftCount: {
      type: Number,
      default: 0,
    },
    
    duplicateCount: {
      type: Number,
      default: 0,
    },
    
    failedCount: {
      type: Number,
      default: 0,
    },
    
    needsVerificationCount: {
      type: Number,
      default: 0,
    },
    
    // Timestamps
    startedAt: {
      type: Date,
      default: null,
    },
    
    completedAt: {
      type: Date,
      default: null,
    },
    
    // Error details
    errorDetails: {
      type: {
        message: String,
        code: String,
        stack: String,
        failedAt: String,
      },
      default: null,
    },
    
    // Additional metadata
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
    
    // Created by
    createdBy: {
      type: String,
      trim: true,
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
ImportJobSchema.index({ supplierSource: 1 });
ImportJobSchema.index({ status: 1 });
ImportJobSchema.index({ createdAt: -1 });
ImportJobSchema.index({ importMethod: 1 });

// Update timestamp before save
ImportJobSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

const ImportJob = mongoose.models.ImportJob || mongoose.model("ImportJob", ImportJobSchema);

export default ImportJob;
