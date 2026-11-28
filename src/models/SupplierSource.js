import mongoose from "mongoose";

const SupplierSourceSchema = new mongoose.Schema(
  {
    // Basic supplier information
    name: {
      type: String,
      required: true,
      trim: true,
    },
    
    websiteUrl: {
      type: String,
      required: true,
      trim: true,
    },
    
    // Approved domains for scraping
    approvedDomains: {
      type: [String],
      default: [],
    },
    
    // Supported categories
    supportedCategories: {
      type: [String],
      default: [],
    },
    
    // Permission and usage status
    permissionStatus: {
      type: String,
      enum: ["authorized", "pending", "denied", "unknown"],
      default: "unknown",
    },
    
    isActive: {
      type: Boolean,
      default: true,
    },
    
    // Enabled import methods
    enabledImportMethods: {
      type: [{
        type: String,
        enum: ["category_page", "product_page", "csv", "excel", "json_feed", "xml_feed", "api"],
      }],
      default: [],
    },
    
    // Extraction configuration
    extractionConfig: {
      type: {
        // CSS selectors for category pages
        categorySelectors: {
          productContainer: String,
          productLink: String,
          productName: String,
          productPrice: String,
          productImage: String,
          pagination: String,
        },
        // CSS selectors for product pages
        productSelectors: {
          productName: String,
          productPrice: String,
          productImage: String,
          productSpecs: String,
          productDescription: String,
        },
        // Pagination handling
        paginationPattern: String,
        maxPages: Number,
      },
      default: {},
    },
    
    // Authentication configuration (for APIs)
    authConfig: {
      type: {
        authType: {
          type: String,
          enum: ["none", "api_key", "bearer_token", "basic"],
          default: "none",
        },
        apiKey: String,
        bearerToken: String,
        username: String,
        password: String,
        headers: {
          type: Map,
          of: String,
          default: {},
        },
      },
      default: {},
    },
    
    // Timestamps
    lastSuccessfulImport: {
      type: Date,
      default: null,
    },
    
    lastSynchronization: {
      type: Date,
      default: null,
    },
    
    // Notes
    notes: {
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
SupplierSourceSchema.index({ name: 1 });
SupplierSourceSchema.index({ websiteUrl: 1 });
SupplierSourceSchema.index({ isActive: 1 });
SupplierSourceSchema.index({ permissionStatus: 1 });

// Update timestamp before save
SupplierSourceSchema.pre("save", function (next) {
  this.updatedAt = new Date();
  next();
});

const SupplierSource = mongoose.models.SupplierSource || mongoose.model("SupplierSource", SupplierSourceSchema);

export default SupplierSource;
