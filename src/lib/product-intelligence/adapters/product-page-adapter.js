import BaseAdapter from "./base-adapter.js";
import { validateUrl } from "../security/url-validator.js";
import rateLimiter from "../security/rate-limiter.js";
import { normalizeProduct } from "../normalizer.js";

/**
 * Individual Product Page Import Adapter
 * Extracts products from individual product URLs
 */
class ProductPageAdapter extends BaseAdapter {
  constructor(config) {
    super(config);
    this.approvedDomains = config.approvedDomains || [];
    this.selectors = config.selectors || {};
    this.products = [];
  }

  async validateSource() {
    const urls = this.config.sourceReference;
    
    if (!Array.isArray(urls)) {
      // Single URL
      const { valid, error } = validateUrl(urls, this.approvedDomains);
      if (!valid) {
        this.addError(error);
        return { valid: false, error };
      }
    } else {
      // Multiple URLs
      for (const url of urls) {
        const { valid, error } = validateUrl(url, this.approvedDomains);
        if (!valid) {
          this.addError(`Invalid URL ${url}: ${error}`);
        }
      }
      
      if (this.hasErrors()) {
        return { valid: false, error: "One or more URLs are invalid" };
      }
    }
    
    // Rate limit check
    const domains = Array.isArray(urls) 
      ? urls.map(u => new URL(u).hostname)
      : [new URL(urls).hostname];
    
    for (const domain of domains) {
      if (!rateLimiter.isAllowed(domain)) {
        this.addError(`Rate limit exceeded for ${domain}`);
        return { valid: false, error: "Rate limit exceeded" };
      }
    }
    
    return { valid: true };
  }

  async extractData() {
    const urls = Array.isArray(this.config.sourceReference) 
      ? this.config.sourceReference 
      : [this.config.sourceReference];
    
    const products = [];
    
    for (const url of urls) {
      try {
        const productData = await this.extractProductFromPage(url);
        if (productData) {
          products.push(productData);
        }
      } catch (error) {
        this.addWarning(`Failed to extract product from ${url}: ${error.message}`);
      }
    }
    
    this.products = products;
    return products;
  }

  async normalizeData(rawData) {
    const normalized = [];
    
    for (const item of rawData) {
      try {
        const normalizedProduct = normalizeProduct(item, {
          category: this.config.category,
          subcategory: this.config.subcategory,
        });
        normalized.push(normalizedProduct);
      } catch (error) {
        this.addWarning(`Failed to normalize product: ${error.message}`);
      }
    }
    
    return normalized;
  }

  /**
   * Extract product data from individual product page
   */
  async extractProductFromPage(url) {
    try {
      const response = await this.fetchWithTimeout(url, 30000);
      
      if (!response.ok) {
        this.addError(`HTTP ${response.status}: ${response.statusText} for ${url}`);
        return null;
      }
      
      const html = await response.text();
      
      // Try structured data first (JSON-LD, microdata)
      const structuredData = this.extractStructuredData(html);
      
      // Extract product data with multiple fallback sources
      const product = {
        url,
        // Name: structured data > meta og:title > title tag > selector
        name: structuredData.name || 
              this.extractMetaProperty(html, "og:title") ||
              this.extractTitle(html) || 
              this.extractBySelector(html, this.selectors.productName),
        // Brand: structured data > meta > selector
        brand: structuredData.brand || 
               this.extractMetaName(html, "brand") ||
               this.extractBySelector(html, this.selectors.brand),
        // Model: structured data > meta > selector
        model: structuredData.model || 
               this.extractMetaName(html, "model") ||
               this.extractBySelector(html, this.selectors.model),
        // Price: structured data > meta og:price:amount > price patterns
        price: structuredData.price || 
               this.extractMetaProperty(html, "og:price:amount") ||
               this.extractMetaProperty(html, "product:price:amount") ||
               this.extractPrice(html),
        // Currency: structured data > meta og:price:currency > detection
        currency: structuredData.currency || 
                  this.extractMetaProperty(html, "og:price:currency") ||
                  this.extractMetaProperty(html, "product:price:currency") ||
                  this.extractCurrency(html),
        // Image: structured data > meta og:image > first non-icon image
        image: structuredData.image || 
               this.extractMetaProperty(html, "og:image") ||
               this.extractMetaProperty(html, "og:image:url") ||
               this.extractImage(html, url),
        // Images: all image sources
        images: this.extractImages(html, url),
        // Description: structured data > meta og:description > description containers
        description: structuredData.description || 
                     this.extractMetaProperty(html, "og:description") ||
                     this.extractMetaName(html, "description") ||
                     this.extractDescription(html),
        // Specifications: structured data > tables > spec patterns
        specifications: structuredData.specifications || 
                        this.extractSpecs(html),
        // Warranty: structured data > meta > selector
        warranty: structuredData.warranty || 
                  this.extractMetaName(html, "warranty") ||
                  this.extractBySelector(html, this.selectors.warranty),
        // Availability: structured data > meta > detection
        availability: structuredData.availability || 
                      this.extractMetaProperty(html, "product:availability") ||
                      this.extractAvailability(html),
        // External ID from structured data
        externalProductId: structuredData.sku || structuredData.mpn || structuredData.id,
      };
      
      // Warn about missing critical data
      if (!product.name) this.addWarning("Product name not found");
      if (!product.price) this.addWarning("Price not found");
      if (!product.image) this.addWarning("Product image not found");
      
      return product;
    } catch (error) {
      this.addError(`Failed to extract from ${url}: ${error.message}`);
      return null;
    }
  }

  /**
   * Extract page title
   */
  extractTitle(html) {
    const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    return match ? match[1].trim() : null;
  }

  /**
   * Extract text by selector (simplified)
   */
  extractBySelector(html, selector) {
    if (!selector) return null;
    
    // Simplified implementation - in production use cheerio
    const regex = new RegExp(`<[^>]*${selector}[^>]*>([^<]+)</[^>]+>`, "i");
    const match = html.match(regex);
    return match ? match[1].trim() : null;
  }

  /**
   * Extract price
   */
  extractPrice(html) {
    const pricePatterns = [
      /₦[\s]*([0-9,]+(?:\.[0-9]{2})?)/,
      /NGN[\s]*([0-9,]+(?:\.[0-9]{2})?)/,
      /\$[\s]*([0-9,]+(?:\.[0-9]{2})?)/,
      /price["\s:]+["\s]*([0-9,]+(?:\.[0-9]{2})?)/i,
    ];
    
    for (const pattern of pricePatterns) {
      const match = html.match(pattern);
      if (match) {
        return parseFloat(match[1].replace(/,/g, ""));
      }
    }
    
    return null;
  }

  /**
   * Extract currency
   */
  extractCurrency(html) {
    if (html.includes("₦") || html.includes("NGN")) return "NGN";
    if (html.includes("$") || html.includes("USD")) return "USD";
    if (html.includes("€") || html.includes("EUR")) return "EUR";
    if (html.includes("£") || html.includes("GBP")) return "GBP";
    return "NGN";
  }

  /**
   * Extract main image
   */
  extractImage(html, baseUrl) {
    const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/i;
    const matches = html.matchAll(imgRegex);
    
    for (const match of matches) {
      const src = match[1];
      // Skip small images (icons, thumbnails)
      if (!src.includes("icon") && !src.includes("logo") && !src.includes("favicon")) {
        return new URL(src, baseUrl).href;
      }
    }
    
    return null;
  }

  /**
   * Extract all images
   */
  extractImages(html, baseUrl) {
    const images = [];
    const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/i;
    const matches = html.matchAll(imgRegex);
    
    for (const match of matches) {
      const src = match[1];
      if (!src.includes("icon") && !src.includes("logo") && !src.includes("favicon")) {
        const absoluteUrl = new URL(src, baseUrl).href;
        if (!images.includes(absoluteUrl)) {
          images.push(absoluteUrl);
        }
      }
    }
    
    return images;
  }

  /**
   * Extract description
   */
  extractDescription(html) {
    // Try common description containers
    const patterns = [
      /<div[^>]*description[^>]*>([\s\S]*?)<\/div>/i,
      /<p[^>]*>([^<]{100,})<\/p>/i,
      /<div[^>]*details[^>]*>([\s\S]*?)<\/div>/i,
    ];
    
    for (const pattern of patterns) {
      const match = html.match(pattern);
      if (match) {
        // Remove HTML tags
        const text = match[1].replace(/<[^>]+>/g, " ").trim();
        if (text.length > 50) {
          return text;
        }
      }
    }
    
    return null;
  }

  /**
   * Extract specifications
   */
  extractSpecs(html) {
    const specs = {};
    
    // Look for spec tables or lists
    const tableRegex = /<table[^>]*>[\s\S]*?<\/table>/gi;
    const tables = html.match(tableRegex) || [];
    
    for (const table of tables) {
      const rowRegex = /<tr[^>]*>[\s\S]*?<\/tr>/gi;
      const rows = table.match(rowRegex) || [];
      
      for (const row of rows) {
        const cellRegex = /<t[dh][^>]*>([^<]*)<\/t[dh]>/gi;
        const cells = row.match(cellRegex) || [];
        
        if (cells.length >= 2) {
          const key = cells[0].replace(/<[^>]+>/g, "").trim();
          const value = cells[1].replace(/<[^>]+>/g, "").trim();
          if (key && value) {
            specs[key] = value;
          }
        }
      }
    }
    
    return specs;
  }

  /**
   * Extract availability
   */
  extractAvailability(html) {
    const lowerHtml = html.toLowerCase();
    
    if (lowerHtml.includes("out of stock") || lowerHtml.includes("unavailable")) {
      return "out_of_stock";
    }
    if (lowerHtml.includes("in stock") || lowerHtml.includes("available")) {
      return "in_stock";
    }
    if (lowerHtml.includes("on request") || lowerHtml.includes("special order")) {
      return "on_request";
    }
    
    return "unknown";
  }

  /**
   * Extract structured data (JSON-LD, microdata)
   */
  extractStructuredData(html) {
    const data = {
      name: null,
      brand: null,
      model: null,
      price: null,
      currency: null,
      image: null,
      description: null,
      specifications: {},
      warranty: null,
      availability: null,
      sku: null,
      mpn: null,
      id: null,
    };

    // Try JSON-LD
    const jsonLdRegex = /<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
    const jsonLdMatches = html.match(jsonLdRegex);
    
    if (jsonLdMatches) {
      for (const match of jsonLdMatches) {
        try {
          const jsonStr = match.replace(/<script[^>]*>|<\/script>/gi, "");
          const jsonData = JSON.parse(jsonStr);
          
          // Handle both single object and array
          const items = Array.isArray(jsonData) ? jsonData : [jsonData];
          
          for (const item of items) {
            if (item["@type"] && (item["@type"].includes("Product") || item["@type"] === "Product")) {
              data.name = data.name || item.name;
              data.brand = data.brand || (item.brand?.name || item.brand);
              data.model = data.model || item.model || item.sku || item.mpn;
              data.price = data.price || (item.offers?.price || item.price);
              data.currency = data.currency || (item.offers?.priceCurrency || item.priceCurrency);
              data.image = data.image || (item.image?.[0] || item.image);
              data.description = data.description || item.description;
              data.sku = data.sku || item.sku;
              data.mpn = data.mpn || item.mpn;
              data.id = data.id || item.identifier || item.productID;
              
              // Extract specifications from additionalProperty
              if (item.additionalProperty && Array.isArray(item.additionalProperty)) {
                for (const prop of item.additionalProperty) {
                  if (prop.name && prop.value) {
                    data.specifications[prop.name] = prop.value;
                  }
                }
              }
              
              // Extract warranty
              if (item.warranty) {
                data.warranty = typeof item.warranty === "string" 
                  ? item.warranty 
                  : item.warranty.description || item.warranty.name;
              }
              
              // Extract availability
              if (item.offers?.availability) {
                const avail = item.offers.availability;
                if (avail.includes("InStock")) data.availability = "in_stock";
                else if (avail.includes("OutOfStock")) data.availability = "out_of_stock";
                else if (avail.includes("PreOrder")) data.availability = "on_request";
              }
            }
          }
        } catch (e) {
          // Invalid JSON, skip
        }
      }
    }

    return data;
  }

  /**
   * Extract meta property (og:, product:, etc.)
   */
  extractMetaProperty(html, property) {
    const regex = new RegExp(`<meta[^>]*property=["']${property}["'][^>]*content=["']([^"']+)["']`, "i");
    const match = html.match(regex);
    return match ? match[1].trim() : null;
  }

  /**
   * Extract meta name
   */
  extractMetaName(html, name) {
    const regex = new RegExp(`<meta[^>]*name=["']${name}["'][^>]*content=["']([^"']+)["']`, "i");
    const match = html.match(regex);
    return match ? match[1].trim() : null;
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

export default ProductPageAdapter;
