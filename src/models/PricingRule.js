import mongoose from "mongoose";

const PricingRuleSchema = new mongoose.Schema(
  {
    // Category
    category: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Subcategory (optional)
    subcategory: {
      type: String,
      trim: true,
    },
    
    // Markup type
    markupType: {
      type: String,
      enum: ["percentage", "fixed", "manual"],
      required: true,
    },
    
    // Markup value
    markupValue: {
      type: Number,
      required: true,
    },
    
    // Minimum profit amount
    minimumProfitAmount: {
      type: Number,
      default: 0,
    },
    
    // Minimum profit margin (percentage)
    minimumProfitMargin: {
      type: Number,
      default: 0,
    },
    
    // Rounding configuration
    roundingConfig: {
      type: {
        enabled: { type: Boolean, default: true },
        precision: { type: Number, default: 0 },
        method: { type: String, enum: ["round", "ceil", "floor"], default: "round" },
      },
      default: { enabled: true, precision: 0, method: "round" },
    },
    
    // Additional costs
    additionalCosts: {
      type: {
        deliveryCost: { type: Number, default: 0 },
        paymentProcessingFee: { type: Number, default: 0 },
        packagingCost: { type: Number, default: 0 },
        otherCosts: { type: Number, default: 0 },
      },
      default: { deliveryCost: 0, paymentProcessingFee: 0, packagingCost: 0, otherCosts: 0 },
    },
    
    // Active status
    isActive: {
      type: Boolean,
      default: true,
    },
    
    // Notes
    notes: {
      type: String,
      trim: true,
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
PricingRuleSchema.index({ category: 1 });
PricingRuleSchema.index({ subcategory: 1 });
PricingRuleSchema.index({ isActive: 1 });

// Update timestamp before save
PricingRuleSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

const PricingRule = mongoose.models.PricingRule || mongoose.model("PricingRule", PricingRuleSchema);

export default PricingRule;
