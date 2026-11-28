/**
 * Base Adapter Contract
 * All import adapters must implement this interface
 */

class BaseAdapter {
  constructor(config) {
    this.config = config;
    this.errors = [];
    this.warnings = [];
  }

  /**
   * Validate the source (URL, file, etc.)
   * @returns {Promise<{valid: boolean, error?: string}>}
   */
  async validateSource() {
    throw new Error("validateSource must be implemented by subclass");
  }

  /**
   * Extract raw data from the source
   * @returns {Promise<Array<Object>>}
   */
  async extractData() {
    throw new Error("extractData must be implemented by subclass");
  }

  /**
   * Normalize extracted data to standard format
   * @param {Array<Object>} rawData
   * @returns {Promise<Array<Object>>}
   */
  async normalizeData(rawData) {
    throw new Error("normalizeData must be implemented by subclass");
  }

  /**
   * Get metadata about the import
   * @returns {Object}
   */
  getMetadata() {
    return {
      adapterName: this.constructor.name,
      sourceType: this.config.sourceType,
      sourceReference: this.config.sourceReference,
      errors: this.errors,
      warnings: this.warnings,
    };
  }

  /**
   * Add an error
   */
  addError(message) {
    this.errors.push(message);
  }

  /**
   * Add a warning
   */
  addWarning(message) {
    this.warnings.push(message);
  }

  /**
   * Check if adapter has errors
   */
  hasErrors() {
    return this.errors.length > 0;
  }
}

export default BaseAdapter;
