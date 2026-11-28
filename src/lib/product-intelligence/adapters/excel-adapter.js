import BaseAdapter from "./base-adapter.js";
import { normalizeProduct } from "../normalizer.js";

/**
 * Excel Import Adapter
 * Extracts products from Excel (.xlsx, .xls) files
 */
class ExcelAdapter extends BaseAdapter {
  constructor(config) {
    super(config);
    this.fieldMapping = config.fieldMapping || {};
    this.specMapping = config.specMapping || {};
    this.categoryMapping = config.categoryMapping || {};
    this.products = [];
  }

  async validateSource() {
    // For Excel, can use fileBuffer or sourceReference
    const buffer = this.config.fileBuffer;
    
    if (!buffer) {
      this.addError("No file buffer provided");
      return { valid: false, error: "No file buffer provided" };
    }
    
    // Check file type from extension or content
    const fileType = this.config.fileType || this.detectFileType(buffer);
    
    if (!["xlsx", "xls"].includes(fileType)) {
      this.addError(`Unsupported file type: ${fileType}`);
      return { valid: false, error: "Unsupported file type" };
    }
    
    return { valid: true };
  }

  async extractData() {
    try {
      const buffer = this.config.fileBuffer;
      
      // Note: In production, use a library like xlsx or exceljs
      // For this implementation, we'll use a simple approach
      // The actual implementation would require npm install xlsx
      
      // Placeholder - in production:
      // const XLSX = require('xlsx');
      // const workbook = XLSX.read(buffer, { type: 'buffer' });
      // const sheetName = workbook.SheetNames[0];
      // const worksheet = workbook.Sheets[sheetName];
      // const jsonData = XLSX.utils.sheet_to_json(worksheet);
      
      // For now, we'll simulate Excel parsing by treating it as CSV
      // This is a fallback - in production use proper Excel library
      const csvData = this.parseAsCSV(buffer);
      
      if (csvData.length === 0) {
        this.addError("No data found in Excel file");
        return [];
      }
      
      this.products = csvData;
      return csvData;
    } catch (error) {
      this.addError(`Failed to parse Excel file: ${error.message}`);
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
   * Detect file type from buffer
   */
  detectFileType(buffer) {
    // Excel magic numbers
    if (buffer.length > 8) {
      const header = buffer.slice(0, 8).toString("hex");
      
      // XLSX (ZIP signature)
      if (header.startsWith("504b0304")) {
        return "xlsx";
      }
      
      // XLS (OLE signature)
      if (header.startsWith("d0cf11e0")) {
        return "xls";
      }
    }
    
    // Fallback to provided file type
    return this.config.fileType || "xlsx";
  }

  /**
   * Parse buffer as CSV (fallback for Excel)
   * In production, use proper Excel library
   */
  parseAsCSV(buffer) {
    const content = buffer.toString("utf-8");
    const lines = content.split("\n").filter(line => line.trim());
    
    if (lines.length === 0) return [];
    
    // Detect delimiter
    const firstLine = lines[0];
    const delimiter = this.detectDelimiter(firstLine);
    
    // Parse header
    const headers = this.parseLine(firstLine, delimiter);
    
    // Parse data rows
    const data = [];
    for (let i = 1; i < lines.length; i++) {
      const values = this.parseLine(lines[i], delimiter);
      
      if (values.length === headers.length) {
        const row = {};
        headers.forEach((header, index) => {
          row[header.trim()] = values[index] ? values[index].trim() : "";
        });
        data.push(row);
      }
    }
    
    return data;
  }

  /**
   * Detect CSV delimiter
   */
  detectDelimiter(line) {
    const delimiters = [",", ";", "\t", "|"];
    let maxCount = 0;
    let bestDelimiter = ",";
    
    for (const delimiter of delimiters) {
      const count = (line.match(new RegExp(`\\${delimiter}`, "g")) || []).length;
      if (count > maxCount) {
        maxCount = count;
        bestDelimiter = delimiter;
      }
    }
    
    return bestDelimiter;
  }

  /**
   * Parse a CSV line
   */
  parseLine(line, delimiter) {
    const values = [];
    let current = "";
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === delimiter && !inQuotes) {
        values.push(current);
        current = "";
      } else {
        current += char;
      }
    }
    
    values.push(current);
    
    return values;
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
    };
    
    for (const [targetField, sourceField] of Object.entries(fieldMap)) {
      if (item[sourceField]) {
        mapped[targetField] = item[sourceField];
      }
    }
    
    // Add remaining fields as custom
    for (const [key, value] of Object.entries(item)) {
      if (!Object.values(fieldMap).includes(key) && value) {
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
      if (originalItem[sourceField]) {
        mappedSpecs[specKey] = originalItem[sourceField];
      }
    }
    
    return mappedSpecs;
  }
}

export default ExcelAdapter;
