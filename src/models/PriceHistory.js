import mongoose from "mongoose";

const PriceHistorySchema = new mongoose.Schema(
  {
    // Product reference
    productId: {
      type: Number,
      required: true,
    },
    
    // Product name for reference
    productName: {
      type: String,
      trim: true,
    },
    
    // Previous price
    previousPrice: {
      type: Number,
      required: true,
    },
    
    // New price
    newPrice: {
      type: Number,
      required: true,
    },
    
    // Source price (if from supplier)
    sourcePrice: {
      type: Number,
      default: null,
    },
    
    // Source ID
    sourceId: {
      type: String,
      trim: true,
    },
    
    // Change reason
    changeReason: {
      type: String,
      enum: ["manual_update", "supplier_update", "rule_based", "correction", "promotion", "other"],
      required: true,
    },
    
    // Additional notes
    notes: {
      type: String,
      trim: true,
    },
    
    // Administrator or system actor
    actor: {
      type: String,
      trim: true,
    },
    
    // Actor type
    actorType: {
      type: String,
      enum: ["admin", "system", "import_job"],
      default: "admin",
    },
    
    // Timestamps
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
PriceHistorySchema.index({ productId: 1 });
PriceHistorySchema.index({ createdAt: -1 });
PriceHistorySchema.index({ changeReason: 1 });

const PriceHistory = mongoose.models.PriceHistory || mongoose.model("PriceHistory", PriceHistorySchema);

export default PriceHistory;
