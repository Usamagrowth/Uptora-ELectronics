/**
 * Visitor and Session ID Management
 * Generates anonymous first-party identifiers for analytics
 */

const VISITOR_ID_KEY = "uptora_visitor_id";
const SESSION_ID_KEY = "uptora_session_id";
const SESSION_START_KEY = "uptora_session_start";
const UTM_PARAMS_KEY = "uptora_utm_params";

const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Generate a random UUID v4
 */
function generateUUID() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  
  // Fallback for older browsers
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Get or create visitor ID (persists across sessions)
 */
export function getVisitorId() {
  if (typeof window === "undefined") return null;
  
  let visitorId = localStorage.getItem(VISITOR_ID_KEY);
  
  if (!visitorId) {
    visitorId = generateUUID();
    localStorage.setItem(VISITOR_ID_KEY, visitorId);
  }
  
  return visitorId;
}

/**
 * Get or create session ID (resets after 30 minutes of inactivity)
 */
export function getSessionId() {
  if (typeof window === "undefined") return null;
  
  const now = Date.now();
  const sessionStart = sessionStorage.getItem(SESSION_START_KEY);
  const sessionId = sessionStorage.getItem(SESSION_ID_KEY);
  
  // Check if session has expired
  if (sessionStart && sessionId) {
    const elapsed = now - parseInt(sessionStart, 10);
    if (elapsed > SESSION_TIMEOUT_MS) {
      // Session expired, create new session
      const newSessionId = generateUUID();
      sessionStorage.setItem(SESSION_ID_KEY, newSessionId);
      sessionStorage.setItem(SESSION_START_KEY, now.toString());
      return newSessionId;
    }
    // Session still valid
    return sessionId;
  }
  
  // No session exists, create new
  const newSessionId = generateUUID();
  sessionStorage.setItem(SESSION_ID_KEY, newSessionId);
  sessionStorage.setItem(SESSION_START_KEY, now.toString());
  return newSessionId;
}

/**
 * Extract UTM parameters from URL
 */
export function extractUTMParams() {
  if (typeof window === "undefined") return null;
  
  const urlParams = new URLSearchParams(window.location.search);
  
  const utmParams = {
    utm_source: urlParams.get("utm_source") || null,
    utm_medium: urlParams.get("utm_medium") || null,
    utm_campaign: urlParams.get("utm_campaign") || null,
    utm_content: urlParams.get("utm_content") || null,
    utm_term: urlParams.get("utm_term") || null,
  };
  
  // Only return if at least one UTM param exists
  const hasUTM = Object.values(utmParams).some((val) => val !== null);
  return hasUTM ? utmParams : null;
}

/**
 * Get cached UTM parameters (captured on first visit)
 */
export function getCachedUTMParams() {
  if (typeof window === "undefined") return null;
  
  const cached = sessionStorage.getItem(UTM_PARAMS_KEY);
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch {
      return null;
    }
  }
  
  return null;
}

/**
 * Cache UTM parameters (call on first visit)
 */
export function cacheUTMParams() {
  if (typeof window === "undefined") return;
  
  const utmParams = extractUTMParams();
  if (utmParams) {
    sessionStorage.setItem(UTM_PARAMS_KEY, JSON.stringify(utmParams));
  }
}

/**
 * Get referrer
 */
export function getReferrer() {
  if (typeof window === "undefined") return null;
  
  // Check if referrer is from same site (internal navigation)
  const referrer = document.referrer;
  if (!referrer) return null;
  
  try {
    const referrerUrl = new URL(referrer);
    const currentUrl = new URL(window.location.href);
    
    // If same domain, return null (internal navigation)
    if (referrerUrl.hostname === currentUrl.hostname) {
      return null;
    }
    
    return referrer;
  } catch {
    return referrer;
  }
}

/**
 * Get device category (simplified)
 */
export function getDeviceCategory() {
  if (typeof window === "undefined") return "unknown";
  
  const ua = navigator.userAgent;
  
  if (/mobile|android|iphone|ipad|ipod/i.test(ua)) {
    return "mobile";
  }
  
  if (/tablet|ipad/i.test(ua)) {
    return "tablet";
  }
  
  return "desktop";
}

/**
 * Initialize visitor/session tracking (call on app mount)
 */
export function initializeTracking() {
  if (typeof window === "undefined") return;
  
  // Ensure visitor ID exists
  getVisitorId();
  
  // Ensure session ID exists
  getSessionId();
  
  // Cache UTM parameters on first visit
  if (!getCachedUTMParams()) {
    cacheUTMParams();
  }
}
