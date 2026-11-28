/**
 * Product Data Normalizer
 * Converts various input formats to standard product schema
 */

/**
 * Normalize a single product record
 * @param {Object} rawProduct - Raw product data from any source
 * @param {Object} options - Normalization options
 * @returns {Object} Normalized product
 */
export function normalizeProduct(rawProduct, options = {}) {
  const {
    category = null,
    subcategory = null,
    currency = "NGN",
  } = options;

  const normalized = {
    // Basic info
    name: normalizeString(rawProduct.name || rawProduct.title || rawProduct.product_name),
    brand: normalizeString(rawProduct.brand || rawProduct.manufacturer || rawProduct.manufacturer_name),
    model: normalizeString(rawProduct.model || rawProduct.model_number || rawProduct.sku),
    category: normalizeString(category || rawProduct.category || rawProduct.product_category),
    subcategory: normalizeString(subcategory || rawProduct.subcategory || rawProduct.product_subcategory),
    
    // Pricing
    supplierPrice: normalizeNumber(rawProduct.price || rawProduct.supplier_price || rawProduct.cost_price),
    supplierCurrency: normalizeString(rawProduct.currency || rawProduct.price_currency || currency),
    priceRetrievalDate: new Date(),
    
    // Description
    shortDescription: normalizeString(rawProduct.short_description || rawProduct.summary || ""),
    fullDescription: normalizeString(rawProduct.description || rawProduct.product_description || rawProduct.details || ""),
    
    // Condition
    condition: normalizeCondition(rawProduct.condition || rawProduct.product_condition),
    
    // Warranty
    warranty: normalizeString(rawProduct.warranty || rawProduct.warranty_info || ""),
    
    // Availability
    availability: normalizeAvailability(rawProduct.availability || rawProduct.stock_status || rawProduct.in_stock),
    
    // Specifications
    specifications: normalizeSpecifications(rawProduct.specifications || rawProduct.specs || rawProduct.attributes || {}),
    
    // Images
    mainImageRef: normalizeString(rawProduct.image || rawProduct.main_image || rawProduct.product_image || rawProduct.thumbnail),
    additionalImageRefs: normalizeImageArray(rawProduct.images || rawProduct.additional_images || rawProduct.product_images || []),
    
    // External references
    externalProductId: normalizeString(rawProduct.id || rawProduct.product_id || rawProduct.sku || rawProduct.external_id),
    originalSourceUrl: normalizeString(rawProduct.url || rawProduct.source_url || rawProduct.product_url),
    manufacturerRef: normalizeString(rawProduct.manufacturer_ref || rawProduct.manufacturer_reference || ""),
    
    // Dimensions
    dimensions: normalizeDimensions(rawProduct.dimensions || rawProduct.size || {}),
    
    // Capacity
    capacity: normalizeString(rawProduct.capacity || ""),
    
    // Compatibility
    compatibility: normalizeArray(rawProduct.compatibility || rawProduct.compatible_with || []),
    
    // Energy info
    energyInfo: normalizeEnergyInfo(rawProduct.energy_info || rawProduct.power || {}),
  };

  return normalized;
}

/**
 * Normalize string (trim, remove extra whitespace)
 */
function normalizeString(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim().replace(/\s+/g, " ");
}

/**
 * Normalize number
 */
function normalizeNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = parseFloat(String(value).replace(/[^0-9.-]/g, ""));
  return isNaN(num) ? null : num;
}

/**
 * Normalize condition
 */
function normalizeCondition(value) {
  if (!value) return "unknown";
  const normalized = String(value).toLowerCase().trim();
  const conditionMap = {
    "new": "new",
    "brand new": "new",
    "refurbished": "refurbished",
    "renewed": "refurbished",
    "used": "used",
    "second hand": "used",
    "pre-owned": "used",
  };
  return conditionMap[normalized] || "unknown";
}

/**
 * Normalize availability
 */
function normalizeAvailability(value) {
  if (!value) return "unknown";
  const normalized = String(value).toLowerCase().trim();
  
  if (normalized === "true" || normalized === "yes" || normalized === "in stock" || normalized === "available") {
    return "in_stock";
  }
  if (normalized === "false" || normalized === "no" || normalized === "out of stock" || normalized === "unavailable") {
    return "out_of_stock";
  }
  if (normalized === "on request" || normalized === "order on request" || normalized === "special order") {
    return "on_request";
  }
  return "unknown";
}

/**
 * Normalize specifications
 */
function normalizeSpecifications(specs) {
  const normalized = {};
  
  if (typeof specs === "object" && specs !== null) {
    for (const [key, value] of Object.entries(specs)) {
      const normalizedKey = normalizeString(key);
      const normalizedValue = normalizeString(value);
      if (normalizedKey && normalizedValue) {
        normalized[normalizedKey] = normalizedValue;
      }
    }
  } else if (typeof specs === "string") {
    // Try to parse string specs
    const parts = specs.split(/[,;\n]/);
    for (const part of parts) {
      const [key, ...valueParts] = part.split(/[:=]/);
      const normalizedKey = normalizeString(key);
      const normalizedValue = normalizeString(valueParts.join("="));
      if (normalizedKey && normalizedValue) {
        normalized[normalizedKey] = normalizedValue;
      }
    }
  }
  
  return normalized;
}

/**
 * Normalize image array
 */
function normalizeImageArray(images) {
  if (!images) return [];
  
  if (typeof images === "string") {
    // Split by common separators
    return images.split(/[,;\n|]/).map(img => normalizeString(img)).filter(Boolean);
  }
  
  if (Array.isArray(images)) {
    return images.map(img => normalizeString(img)).filter(Boolean);
  }
  
  return [];
}

/**
 * Normalize dimensions
 */
function normalizeDimensions(dimensions) {
  if (!dimensions || typeof dimensions !== "object") return {};
  
  return {
    length: normalizeNumber(dimensions.length || dimensions.l),
    width: normalizeNumber(dimensions.width || dimensions.w),
    height: normalizeNumber(dimensions.height || dimensions.h),
    weight: normalizeNumber(dimensions.weight || dimensions.wt),
    unit: normalizeString(dimensions.unit || dimensions.u) || "cm",
  };
}

/**
 * Normalize energy info
 */
function normalizeEnergyInfo(energyInfo) {
  if (!energyInfo || typeof energyInfo !== "object") return {};
  
  return {
    powerConsumption: normalizeString(energyInfo.power_consumption || energyInfo.power || ""),
    voltage: normalizeString(energyInfo.voltage || energyInfo.volts || ""),
    frequency: normalizeString(energyInfo.frequency || energyInfo.hz || ""),
    energyRating: normalizeString(energyInfo.energy_rating || energyInfo.rating || ""),
  };
}

/**
 * Normalize array
 */
function normalizeArray(value) {
  if (!value) return [];
  
  if (typeof value === "string") {
    return value.split(/[,;\n|]/).map(item => normalizeString(item)).filter(Boolean);
  }
  
  if (Array.isArray(value)) {
    return value.map(item => normalizeString(item)).filter(Boolean);
  }
  
  return [];
}

/**
 * Validate normalized product
 * @param {Object} product - Normalized product
 * @returns {Object} {valid: boolean, missingFields: Array<string>, warnings: Array<string>}
 */
export function validateNormalizedProduct(product) {
  const missingFields = [];
  const warnings = [];
  
  // Critical required fields
  const requiredFields = ["name", "category"];
  for (const field of requiredFields) {
    if (!product[field] || product[field].trim() === "") {
      missingFields.push(field);
    }
  }
  
  // Important but not blocking fields
  const importantFields = {
    brand: "Product brand",
    model: "Product model",
    supplierPrice: "Supplier price",
    mainImageRef: "Product image",
    fullDescription: "Product description",
  };
  
  for (const [field, label] of Object.entries(importantFields)) {
    if (!product[field] || (typeof product[field] === "string" && product[field].trim() === "")) {
      warnings.push(`${label} is missing`);
    }
  }
  
  // Check specifications
  if (!product.specifications || Object.keys(product.specifications).length === 0) {
    warnings.push("No specifications provided");
  }
  
  // Check price validity
  if (product.supplierPrice && (product.supplierPrice <= 0 || isNaN(product.supplierPrice))) {
    warnings.push("Invalid supplier price");
  }
  
  return {
    valid: missingFields.length === 0,
    missingFields,
    warnings,
  };
}
