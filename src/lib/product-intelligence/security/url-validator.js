/**
 * URL Validation and SSRF Protection
 */

/**
 * Validate URL and ensure it's safe to access
 * @param {string} url - URL to validate
 * @param {Array<string>} approvedDomains - List of approved domains
 * @returns {Object} {valid: boolean, error?: string, domain?: string}
 */
export function validateUrl(url, approvedDomains = []) {
  try {
    const parsedUrl = new URL(url);
    
    // Check protocol
    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
      return { valid: false, error: "Only HTTP and HTTPS protocols are allowed" };
    }
    
    // SSRF Protection: Block localhost and private IP ranges
    const hostname = parsedUrl.hostname.toLowerCase();
    
    // Block localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      return { valid: false, error: "Access to localhost is not allowed" };
    }
    
    // Block private IP ranges
    const privateIpPatterns = [
      /^10\./,
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
      /^192\.168\./,
      /^0\./,
      /^169\.254\./,
      /^::1$/,
      /^fc00:/i,
      /^fe80:/i,
    ];
    
    for (const pattern of privateIpPatterns) {
      if (pattern.test(hostname)) {
        return { valid: false, error: "Access to private IP ranges is not allowed" };
      }
    }
    
    // Block internal hostnames
    const internalHostnames = ['internal', 'localhost', 'local', 'home', 'lan'];
    if (internalHostnames.includes(hostname)) {
      return { valid: false, error: "Access to internal hostnames is not allowed" };
    }
    
    // Check approved domains if provided
    if (approvedDomains.length > 0) {
      const domain = parsedUrl.hostname;
      const isApproved = approvedDomains.some(approvedDomain => {
        return domain === approvedDomain || domain.endsWith(`.${approvedDomain}`);
      });
      
      if (!isApproved) {
        return { valid: false, error: `Domain ${domain} is not in the approved list` };
      }
    }
    
    return { valid: true, domain: parsedUrl.hostname };
  } catch (error) {
    return { valid: false, error: `Invalid URL: ${error.message}` };
  }
}

/**
 * Extract domain from URL
 * @param {string} url
 * @returns {string|null}
 */
export function extractDomain(url) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname;
  } catch {
    return null;
  }
}

/**
 * Check if URL is from same domain
 * @param {string} url1
 * @param {string} url2
 * @returns {boolean}
 */
export function isSameDomain(url1, url2) {
  const domain1 = extractDomain(url1);
  const domain2 = extractDomain(url2);
  return domain1 && domain2 && domain1 === domain2;
}
