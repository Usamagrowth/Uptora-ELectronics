import BaseAdapter from "./base-adapter.js";
import { validateUrl } from "../security/url-validator.js";
import rateLimiter from "../security/rate-limiter.js";
import { normalizeProduct } from "../normalizer.js";

/**
 * Category Page Import Adapter
 * Extracts products from supplier category pages
 */
class CategoryPageAdapter extends BaseAdapter {
  constructor(config) {
    super(config);
    this.approvedDomains = config.approvedDomains || [];
    this.selectors = config.selectors || {};
    this.maxPages = config.maxPages || 5;
    this.products = [];
  }

  async validateSource() {
    const { valid, error } = validateUrl(this.config.sourceReference, this.approvedDomains);
    
    if (!valid) {
      this.addError(error);
      return { valid: false, error };
    }
    
    // Rate limit check
    const domain = new URL(this.config.sourceReference).hostname;
    if (!rateLimiter.isAllowed(domain)) {
      this.addError(`Rate limit exceeded for ${domain}`);
      return { valid: false, error: "Rate limit exceeded" };
    }
    
    return { valid: true };
  }

  async extractData() {
    const url = this.config.sourceReference;
    
    try {
      // Use a simple fetch to get the page content
      // Note: In production, you might want to use a proper scraping library like puppeteer
      // or a service like Apify, ScraperAPI, etc.
      const response = await this.fetchWithTimeout(url, 30000);
      
      if (!response.ok) {
        this.addError(`HTTP ${response.status}: ${response.statusText}`);
        return [];
      }
      
      const html = await response.text();
      
      // Extract product URLs from the category page
      const productUrls = this.extractProductUrls(html, url);
      
      if (productUrls.length === 0) {
        this.addWarning("No product URLs found on category page");
        return [];
      }
      
      // Limit products as requested
      const limitedUrls = productUrls.slice(0, this.config.productLimit || 15);
      
      // Extract product details from each product page
      const products = [];
      for (const productUrl of limitedUrls) {
        try {
          const productData = await this.extractProductFromPage(productUrl);
          if (productData) {
            products.push(productData);
          }
        } catch (error) {
          this.addWarning(`Failed to extract product from ${productUrl}: ${error.message}`);
        }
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
   * Extract product URLs from category page HTML
   */
  extractProductUrls(html, baseUrl) {
    const urls = [];
    
    // Simple regex-based extraction (for production, use proper HTML parser)
    // This is a basic implementation - in production, use cheerio or similar
    const linkRegex = /<a[^>]+href=["']([^"']+)["'][^>]*>/gi;
    let match;
    
    while ((match = linkRegex.exec(html)) !== null) {
      const href = match[1];
      
      // Skip non-product links
      if (href.includes("#") || href.includes("javascript:") || href.includes("mailto:")) {
        continue;
      }
      
      // Resolve relative URLs
      const absoluteUrl = new URL(href, baseUrl).href;
      
      // Add if not already in list
      if (!urls.includes(absoluteUrl)) {
        urls.push(absoluteUrl);
      }
    }
    
    return urls;
  }

  /**
   * Extract product data from individual product page
   */
  async extractProductFromPage(url) {
    try {
      const response = await this.fetchWithTimeout(url, 30000);
      
      if (!response.ok) {
        this.addWarning(`HTTP ${response.status} for ${url}`);
        return null;
      }
      
      const html = await response.text();
      
      // Try structured data first
      const structuredData = this.extractStructuredData(html);
      
      // Extract product data with multiple fallback sources
      const product = {
        url,
        name: structuredData.name || 
              this.extractMetaProperty(html, "og:title") ||
              this.extractTitle(html) || 
              this.extractBySelector(html, this.selectors.productName),
        brand: structuredData.brand || 
               this.extractMetaName(html, "brand") ||
               this.extractBySelector(html, this.selectors.brand),
        model: structuredData.model || 
               this.extractMetaName(html, "model") ||
               this.extractBySelector(html, this.selectors.model),
        price: structuredData.price || 
               this.extractMetaProperty(html, "og:price:amount") ||
               this.extractMetaProperty(html, "product:price:amount") ||
               this.extractPrice(html),
        currency: structuredData.currency || 
                  this.extractMetaProperty(html, "og:price:currency") ||
                  this.extractMetaProperty(html, "product:price:currency") ||
                  this.extractCurrency(html),
        image: structuredData.image || 
               this.extractMetaProperty(html, "og:image") ||
               this.extractMetaProperty(html, "og:image:url") ||
               this.extractImage(html, url),
        images: this.extractImages(html, url),
        description: structuredData.description || 
                     this.extractMetaProperty(html, "og:description") ||
                     this.extractMetaName(html, "description") ||
                     this.extractBySelector(html, this.selectors.productDescription),
        specifications: structuredData.specifications || 
                        this.extractSpecs(html),
        warranty: structuredData.warranty || 
                  this.extractMetaName(html, "warranty") ||
                  this.extractBySelector(html, this.selectors.warranty),
        availability: structuredData.availability || 
                      this.extractMetaProperty(html, "product:availability") ||
                      this.extractAvailability(html),
        externalProductId: structuredData.sku || structuredData.mpn || structuredData.id,
      };
      
      // Warn about missing critical data
      if (!product.name) this.addWarning(`Product name not found for ${url}`);
      if (!product.price) this.addWarning(`Price not found for ${url}`);
      if (!product.image) this.addWarning(`Product image not found for ${url}`);
      
      return product;
    } catch (error) {
      this.addWarning(`Failed to extract from ${url}: ${error.message}`);
      return null;
    }
  }

  /**
   * Extract text by CSS selector (simplified implementation)
   */
  extractBySelector(html, selector) {
    if (!selector) return null;
    
    // This is a simplified implementation
    // In production, use cheerio or similar library
    const regex = new RegExp(`<[^>]*${selector}[^>]*>([^<]+)</[^>]+>`, "i");
    const match = html.match(regex);
    return match ? match[1].trim() : null;
  }

  /**
   * Extract page title
   */
  extractTitle(html) {
    const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    return match ? match[1].trim() : null;
  }

  /**
   * Extract price from HTML
   */
  extractPrice(html) {
    // Try common price patterns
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
   * Extract image URL
   */
  extractImage(html, baseUrl) {
    const imgRegex = /<img[^>]+src=["']([^"']+)["'][^>]*>/i;
    const match = html.match(imgRegex);
    
    if (match) {
      const src = match[1];
      return new URL(src, baseUrl).href;
    }
    
    return null;
  }

  /**
   * Extract specifications
   */
  extractSpecs(html) {
    const specs = {};
    
    // Look for spec tables first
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
    
    // Fallback to spec patterns
    const specPatterns = [
      { key: "brand", pattern: /brand["\s:]+["\s]*([^<,]+)/i },
      { key: "model", pattern: /model["\s:]+["\s]*([^<,]+)/i },
      { key: "warranty", pattern: /warranty["\s:]+["\s]*([^<,]+)/i },
    ];
    
    for (const { key, pattern } of specPatterns) {
      if (!specs[key]) {
        const match = html.match(pattern);
        if (match) {
          specs[key] = match[1].trim();
        }
      }
    }
    
    return specs;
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
              
              if (item.additionalProperty && Array.isArray(item.additionalProperty)) {
                for (const prop of item.additionalProperty) {
                  if (prop.name && prop.value) {
                    data.specifications[prop.name] = prop.value;
                  }
                }
              }
              
              if (item.warranty) {
                data.warranty = typeof item.warranty === "string" 
                  ? item.warranty 
                  : item.warranty.description || item.warranty.name;
              }
              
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

export default CategoryPageAdapter;
