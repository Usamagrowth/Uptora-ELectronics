import BaseAdapter from "./base-adapter.js";
import { validateUrl } from "../security/url-validator.js";
import rateLimiter from "../security/rate-limiter.js";
import { normalizeProduct } from "../normalizer.js";

/**
 * Supplier API Import Adapter
 * Extracts products from documented supplier REST APIs
 */
class SupplierAPIAdapter extends BaseAdapter {
  constructor(config) {
    super(config);
    this.endpoint = config.endpoint;
    this.authConfig = config.authConfig || {};
    this.headers = config.headers || {};
    this.pagination = config.pagination || {};
    this.products = [];
  }

  async validateSource() {
    if (!this.endpoint) {
      this.addError("No API endpoint configured");
      return { valid: false, error: "No API endpoint configured" };
    }
    
    const { valid, error } = validateUrl(this.endpoint, this.config.approvedDomains || []);
    
    if (!valid) {
      this.addError(error);
      return { valid: false, error };
    }
    
    // Rate limit check
    const domain = new URL(this.endpoint).hostname;
    if (!rateLimiter.isAllowed(domain)) {
      this.addError(`Rate limit exceeded for ${domain}`);
      return { valid: false, error: "Rate limit exceeded" };
    }
    
    return { valid: true };
  }

  async extractData() {
    try {
      const products = [];
      let currentPage = 1;
      let hasMorePages = true;
      
      while (hasMorePages && products.length < (this.config.productLimit || 100)) {
        const pageData = await this.fetchPage(currentPage);
        
        if (!pageData || pageData.length === 0) {
          hasMorePages = false;
          break;
        }
        
        products.push(...pageData);
        
        // Check pagination
        if (this.pagination.type === "page" && pageData.length < this.pagination.pageSize) {
          hasMorePages = false;
        } else if (this.pagination.type === "cursor") {
          // Cursor-based pagination would need specific implementation
          hasMorePages = false;
        } else {
          currentPage++;
          
          // Safety limit
          if (currentPage > (this.pagination.maxPages || 10)) {
            hasMorePages = false;
          }
        }
      }
      
      if (products.length === 0) {
        this.addWarning("No products found in API response");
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
        if (mappedItem.category && this.config.categoryMapping && this.config.categoryMapping[mappedItem.category]) {
          mappedItem.category = this.config.categoryMapping[mappedItem.category];
        }
        
        const normalizedProduct = normalizeProduct(mappedItem, {
          category: this.config.category || mappedItem.category,
          subcategory: this.config.subcategory || mappedItem.subcategory,
        });
        
        // Apply spec mapping
        if (this.config.specMapping && Object.keys(this.config.specMapping).length > 0) {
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
   * Fetch a single page from the API
   */
  async fetchPage(page) {
    try {
      const url = this.buildPaginatedUrl(page);
      const headers = this.buildHeaders();
      
      const response = await this.fetchWithTimeout(url, 30000, headers);
      
      if (!response.ok) {
        this.addError(`HTTP ${response.status}: ${response.statusText}`);
        return [];
      }
      
      const data = await response.json();
      
      // Extract products array based on configuration
      const productsPath = this.config.productsPath || "products";
      const products = this.getNestedValue(data, productsPath);
      
      if (!Array.isArray(products)) {
        this.addError(`Products path '${productsPath}' does not return an array`);
        return [];
      }
      
      return products;
    } catch (error) {
      this.addError(`Failed to fetch page ${page}: ${error.message}`);
      return [];
    }
  }

  /**
   * Build URL with pagination parameters
   */
  buildPaginatedUrl(page) {
    const url = new URL(this.endpoint);
    
    if (this.pagination.type === "page") {
      const pageParam = this.pagination.pageParam || "page";
      const limitParam = this.pagination.limitParam || "limit";
      const pageSize = this.pagination.pageSize || 50;
      
      url.searchParams.set(pageParam, page);
      url.searchParams.set(limitParam, pageSize);
    }
    
    // Add category filter if configured
    if (this.config.category) {
      const categoryParam = this.pagination.categoryParam || "category";
      url.searchParams.set(categoryParam, this.config.category);
    }
    
    return url.toString();
  }

  /**
   * Build request headers with authentication
   */
  buildHeaders() {
    const headers = {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      "Accept": "application/json",
      ...this.headers,
    };
    
    // Add authentication
    switch (this.authConfig.authType) {
      case "api_key":
        const apiKeyHeader = this.authConfig.apiKeyHeader || "X-API-Key";
        headers[apiKeyHeader] = this.authConfig.apiKey;
        break;
      
      case "bearer_token":
        headers["Authorization"] = `Bearer ${this.authConfig.bearerToken}`;
        break;
      
      case "basic":
        const credentials = btoa(`${this.authConfig.username}:${this.authConfig.password}`);
        headers["Authorization"] = `Basic ${credentials}`;
        break;
      
      default:
        // No authentication
        break;
    }
    
    return headers;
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
      name: this.config.fieldMapping?.name || "name",
      brand: this.config.fieldMapping?.brand || "brand",
      model: this.config.fieldMapping?.model || "model",
      category: this.config.fieldMapping?.category || "category",
      subcategory: this.config.fieldMapping?.subcategory || "subcategory",
      price: this.config.fieldMapping?.price || "price",
      currency: this.config.fieldMapping?.currency || "currency",
      description: this.config.fieldMapping?.description || "description",
      image: this.config.fieldMapping?.image || "image",
      images: this.config.fieldMapping?.images || "images",
      warranty: this.config.fieldMapping?.warranty || "warranty",
      condition: this.config.fieldMapping?.condition || "condition",
      availability: this.config.fieldMapping?.availability || "availability",
      id: this.config.fieldMapping?.id || "id",
      sku: this.config.fieldMapping?.sku || "sku",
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
    
    for (const [specKey, sourceField] of Object.entries(this.config.specMapping || {})) {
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
  async fetchWithTimeout(url, timeout, headers) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
      const response = await fetch(url, {
        signal: controller.signal,
        headers,
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }
}

export default SupplierAPIAdapter;
