import BaseAdapter from "./base-adapter.js";
import { validateUrl } from "../security/url-validator.js";
import rateLimiter from "../security/rate-limiter.js";
import { normalizeProduct } from "../normalizer.js";

/**
 * JSON Feed Import Adapter
 * Extracts products from JSON feeds
 */
class JSONFeedAdapter extends BaseAdapter {
  constructor(config) {
    super(config);
    this.fieldMapping = config.fieldMapping || {};
    this.specMapping = config.specMapping || {};
    this.categoryMapping = config.categoryMapping || {};
    this.products = [];
  }

  async validateSource() {
    const source = this.config.sourceReference;
    
    // Check if it's a URL or direct JSON content
    if (source.startsWith("http://") || source.startsWith("https://")) {
      const { valid, error } = validateUrl(source, this.config.approvedDomains || []);
      
      if (!valid) {
        this.addError(error);
        return { valid: false, error };
      }
      
      // Rate limit check
      const domain = new URL(source).hostname;
      if (!rateLimiter.isAllowed(domain)) {
        this.addError(`Rate limit exceeded for ${domain}`);
        return { valid: false, error: "Rate limit exceeded" };
      }
    } else {
      // Direct JSON content
      try {
        JSON.parse(source);
      } catch (error) {
        this.addError("Invalid JSON content");
        return { valid: false, error: "Invalid JSON content" };
      }
    }
    
    return { valid: true };
  }

  async extractData() {
    try {
      let jsonData;
      
      if (this.config.sourceReference.startsWith("http://") || 
          this.config.sourceReference.startsWith("https://")) {
        // Fetch from URL
        const response = await this.fetchWithTimeout(this.config.sourceReference, 30000);
        
        if (!response.ok) {
          this.addError(`HTTP ${response.status}: ${response.statusText}`);
          return [];
        }
        
        jsonData = await response.json();
      } else {
        // Parse direct JSON content
        jsonData = JSON.parse(this.config.sourceReference);
      }
      
      // Extract products array based on configuration
      const productsPath = this.config.productsPath || "products";
      const products = this.getNestedValue(jsonData, productsPath);
      
      if (!Array.isArray(products)) {
        this.addError(`Products path '${productsPath}' does not return an array`);
        return [];
      }
      
      if (products.length === 0) {
        this.addWarning("No products found in feed");
        return [];
      }
      
      this.products = products;
      return products;
    } catch (error) {
      this.addError(`Failed to extract data: ${error.message}`);
      return [];
    }
  }

  async normalizeData(rawData) {
    const normalized = [];
    
    for (const item of rawData) {
      try {
        // Apply field mapping
        const mappedItem = this.applyFieldMapping(item);
        
        // Apply category mapping
        if (mappedItem.category && this.categoryMapping[mappedItem.category]) {
          mappedItem.category = this.categoryMapping[mappedItem.category];
        }
        
        const normalizedProduct = normalizeProduct(mappedItem, {
          category: this.config.category || mappedItem.category,
          subcategory: this.config.subcategory || mappedItem.subcategory,
        });
        
        // Apply spec mapping
        if (this.specMapping && Object.keys(this.specMapping).length > 0) {
          normalizedProduct.specifications = this.applySpecMapping(
            normalizedProduct.specifications,
            item
          );
        }
        
        normalized.push(normalizedProduct);
      } catch (error) {
        this.addWarning(`Failed to normalize product: ${error.message}`);
      }
    }
    
    return normalized;
  }

  /**
   * Get nested value from object using dot notation
   */
  getNestedValue(obj, path) {
    return path.split(".").reduce((current, key) => {
      return current && current[key] !== undefined ? current[key] : undefined;
    }, obj);
  }

  /**
   * Apply field mapping
   */
  applyFieldMapping(item) {
    const mapped = {};
    
    // Standard field mappings
    const fieldMap = {
      name: this.fieldMapping.name || "name",
      brand: this.fieldMapping.brand || "brand",
      model: this.fieldMapping.model || "model",
      category: this.fieldMapping.category || "category",
      subcategory: this.fieldMapping.subcategory || "subcategory",
      price: this.fieldMapping.price || "price",
      currency: this.fieldMapping.currency || "currency",
      description: this.fieldMapping.description || "description",
      image: this.fieldMapping.image || "image",
      images: this.fieldMapping.images || "images",
      warranty: this.fieldMapping.warranty || "warranty",
      condition: this.fieldMapping.condition || "condition",
      availability: this.fieldMapping.availability || "availability",
      id: this.fieldMapping.id || "id",
      sku: this.fieldMapping.sku || "sku",
    };
    
    for (const [targetField, sourceField] of Object.entries(fieldMap)) {
      const value = this.getNestedValue(item, sourceField);
      if (value !== undefined && value !== null) {
        mapped[targetField] = value;
      }
    }
    
    // Add remaining fields as custom
    for (const [key, value] of Object.entries(item)) {
      if (!Object.values(fieldMap).includes(key) && value !== undefined && value !== null) {
        mapped[key] = value;
      }
    }
    
    return mapped;
  }

  /**
   * Apply spec mapping
   */
  applySpecMapping(specs, originalItem) {
    const mappedSpecs = { ...specs };
    
    for (const [specKey, sourceField] of Object.entries(this.specMapping)) {
      const value = this.getNestedValue(originalItem, sourceField);
      if (value !== undefined && value !== null) {
        mappedSpecs[specKey] = value;
      }
    }
    
    return mappedSpecs;
  }

  /**
   * Fetch with timeout
   */
  async fetchWithTimeout(url, timeout) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          "Accept": "application/json",
        },
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }
}

export default JSONFeedAdapter;
