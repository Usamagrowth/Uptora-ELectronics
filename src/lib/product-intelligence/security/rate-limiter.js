/**
 * Simple in-memory rate limiter
 * For production, consider using Redis or a dedicated rate limiting service
 */

class RateLimiter {
  constructor(options = {}) {
    this.maxRequests = options.maxRequests || 10;
    this.windowMs = options.windowMs || 60000; // 1 minute default
    this.requests = new Map();
    this.cleanupInterval = setInterval(() => this.cleanup(), this.windowMs);
  }

  /**
   * Check if request is allowed
   * @param {string} key - Identifier (e.g., IP address, supplier ID)
   * @returns {boolean}
   */
  isAllowed(key) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    if (!this.requests.has(key)) {
      this.requests.set(key, []);
    }
    
    const timestamps = this.requests.get(key);
    
    // Remove old requests outside the window
    const recentRequests = timestamps.filter(t => t > windowStart);
    this.requests.set(key, recentRequests);
    
    if (recentRequests.length >= this.maxRequests) {
      return false;
    }
    
    // Add current request
    recentRequests.push(now);
    this.requests.set(key, recentRequests);
    
    return true;
  }

  /**
   * Get remaining requests for a key
   * @param {string} key
   * @returns {number}
   */
  getRemaining(key) {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    if (!this.requests.has(key)) {
      return this.maxRequests;
    }
    
    const timestamps = this.requests.get(key);
    const recentRequests = timestamps.filter(t => t > windowStart);
    
    return Math.max(0, this.maxRequests - recentRequests.length);
  }

  /**
   * Reset rate limit for a key
   * @param {string} key
   */
  reset(key) {
    this.requests.delete(key);
  }

  /**
   * Cleanup old entries
   */
  cleanup() {
    const now = Date.now();
    const windowStart = now - this.windowMs;
    
    for (const [key, timestamps] of this.requests.entries()) {
      const recentRequests = timestamps.filter(t => t > windowStart);
      if (recentRequests.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, recentRequests);
      }
    }
  }

  /**
   * Cleanup on destroy
   */
  destroy() {
    clearInterval(this.cleanupInterval);
    this.requests.clear();
  }
}

// Singleton instance
const globalRateLimiter = new RateLimiter({
  maxRequests: 10,
  windowMs: 60000,
});

export default globalRateLimiter;
