import BaseAdapter from "./base-adapter.js";
import { validateUrl } from "../security/url-validator.js";
import rateLimiter from "../security/rate-limiter.js";
import { normalizeProduct } from "../normalizer.js";

/**
 * XML Feed Import Adapter
 * Extracts products from XML feeds
 */
class XMLFeedAdapter extends BaseAdapter {
  constructor(config) {
    super(config);
    this.fieldMapping = config.fieldMapping || {};
    this.specMapping = config.specMapping || {};
    this.categoryMapping = config.categoryMapping || {};
    this.products = [];
  }

  async validateSource() {
    const source = this.config.sourceReference;
    
    // Check if it's a URL or direct XML content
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
      // Validate XML content
      if (!source.trim().startsWith("<")) {
        this.addError("Invalid XML content");
        return { valid: false, error: "Invalid XML content" };
      }
    }
    
    return { valid: true };
  }

  async extractData() {
    try {
      let xmlContent;
      
      if (this.config.sourceReference.startsWith("http://") || 
          this.config.sourceReference.startsWith("https://")) {
        // Fetch from URL
        const response = await this.fetchWithTimeout(this.config.sourceReference, 30000);
        
        if (!response.ok) {
          this.addError(`HTTP ${response.status}: ${response.statusText}`);
          return [];
        }
        
        xmlContent = await response.text();
      } else {
        // Use direct XML content
        xmlContent = this.config.sourceReference;
      }
      
      // Parse XML to object
      const jsonData = this.parseXML(xmlContent);
      
      // Extract products array based on configuration
      const productsPath = this.config.productsPath || "products.product";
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
   * Parse XML to JavaScript object
   * Simplified XML parser - in production use a proper library like xml2js
   */
  parseXML(xmlString) {
    // Simple XML to JSON conversion
    // In production, use xml2js or similar library
    const result = {};
    
    // Remove XML declaration
    xmlString = xmlString.replace(/<\?xml[^>]*\?>/, "");
    
    // Parse root element
    const rootMatch = xmlString.match(/<([^>]+)>([\s\S]*)<\/\1>/);
    if (!rootMatch) {
      return result;
    }
    
    const rootName = rootMatch[1];
    const rootContent = rootMatch[2];
    
    result[rootName] = this.parseXMLContent(rootContent);
    
    return result;
  }

  /**
   * Parse XML content recursively
   */
  parseXMLContent(content) {
    const result = {};
    
    // Match all elements
    const elementRegex = /<([^>]+)>([\s\S]*?)<\/\1>/g;
    let match;
    
    while ((match = elementRegex.exec(content)) !== null) {
      const elementName = match[1];
      const elementContent = match[2];
      
      // Check if element has children
      if (elementContent.match(/<[^>]+>/)) {
        // Has children - parse recursively
        const childResult = this.parseXMLContent(elementContent);
        
        // Handle multiple elements with same name
        if (result[elementName]) {
          if (!Array.isArray(result[elementName])) {
            result[elementName] = [result[elementName]];
          }
          result[elementName].push(childResult);
        } else {
          result[elementName] = childResult;
        }
      } else {
        // Text content
        const text = elementContent.trim();
        
        if (result[elementName]) {
          if (!Array.isArray(result[elementName])) {
            result[elementName] = [result[elementName]];
          }
          result[elementName].push(text);
        } else {
          result[elementName] = text;
        }
      }
    }
    
    return result;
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
          "Accept": "application/xml, text/xml",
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

export default XMLFeedAdapter;
