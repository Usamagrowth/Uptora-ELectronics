import mongoose from "mongoose";

const ImportMappingTemplateSchema = new mongoose.Schema(
  {
    // Supplier reference
    supplierSource: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SupplierSource",
      required: true,
    },
    
    // Template name
    templateName: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Import method
    importMethod: {
      type: String,
      enum: ["csv", "excel", "json_feed", "xml_feed", "api"],
      required: true,
    },
    
    // Field mapping
    fieldMapping: {
      type: {
        // Standard fields
        name: String,
        brand: String,
        model: String,
        category: String,
        subcategory: String,
        price: String,
        currency: String,
        description: String,
        specifications: String,
        image: String,
        images: String,
        warranty: String,
        condition: String,
        availability: String,
        // Custom fields
        customFields: {
          type: Map,
          of: String,
          default: {},
        },
      },
      default: {},
    },
    
    // Specification mapping
    specMapping: {
      type: Map,
      of: String,
      default: {},
    },
    
    // Image URL mapping
    imageMapping: {
      type: {
        mainImage: String,
        additionalImages: String,
        imageSeparator: { type: String, default: "," },
      },
      default: {},
    },
    
    // Category mapping
    categoryMapping: {
      type: Map,
      of: String,
      default: {},
    },
    
    // Validation rules
    validationRules: {
      type: {
        requiredFields: {
          type: [String],
          default: [],
        },
        uniqueFields: {
          type: [String],
          default: [],
        },
        fieldTypes: {
          type: Map,
          of: String,
          default: {},
        },
      },
      default: {},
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
ImportMappingTemplateSchema.index({ supplierSource: 1 });
ImportMappingTemplateSchema.index({ importMethod: 1 });
ImportMappingTemplateSchema.index({ isActive: 1 });

// Update timestamp before save
ImportMappingTemplateSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

const ImportMappingTemplate = mongoose.models.ImportMappingTemplate || mongoose.model("ImportMappingTemplate", ImportMappingTemplateSchema);

export default ImportMappingTemplate;
