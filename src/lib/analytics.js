/**
 * E-commerce Analytics Helper
 * Supports Google Analytics 4 (GA4), Meta Pixel (Facebook Pixel), TikTok Pixel, and MongoDB Analytics
 */

// GA4 Tracking ID
const GA4_MEASUREMENT_ID = "G-JMNCP6621E";

// Meta Pixel ID (will be loaded via environment or fallback)
const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || null;

// TikTok Pixel ID (will be loaded via environment or fallback)
const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || null;

/**
 * Safe window.gtag wrapper
 */
function gtag(...args) {
  if (typeof window !== "undefined" && window.gtag) {
    window.gtag(...args);
  }
}

/**
 * Safe window.fbq wrapper
 */
function fbq(...args) {
  if (typeof window !== "undefined" && window.fbq) {
    window.fbq(...args);
  }
}

/**
 * Safe window.ttq wrapper (TikTok Pixel)
 * TikTok Pixel uses a queue array with helper methods
 * The official code creates ttq as an array with method helpers
 */
function ttq(...args) {
  try {
    if (typeof window !== "undefined" && window.ttq) {
      // TikTok Pixel uses queue pattern: ttq.push(['track', 'PageView'])
      // The official code adds helper methods to the array
      window.ttq.push(args);
    }
  } catch (error) {
    // Silently fail to avoid breaking page functionality
    console.error("[TikTok Pixel] Tracking error:", error);
  }
}

/**
 * Track page view (SPA navigation)
 */
export function trackPageView(pagePath, pageTitle) {
  if (typeof window === "undefined") return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  // GA4 page view
  gtag("event", "page_view", {
    page_location: window.location.href,
    page_path: pagePath,
    page_title: pageTitle,
  });

  // Meta Pixel page view
  fbq("track", "PageView");

  // TikTok Pixel page view
  ttq(["track", "PageView"]);

  // MongoDB page view
  trackToMongoDB({
    eventType: "PageView",
    ...trackingData,
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track view content (product page)
 */
export function trackViewContent(product) {
  if (typeof window === "undefined" || !product) return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  // GA4 view_item
  gtag("event", "view_item", {
    currency: "NGN",
    value: product.price || 0,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        category: product.category || "Uncategorized",
        price: product.price || 0,
        quantity: 1,
      },
    ],
  });

  // Meta Pixel ViewContent
  fbq("track", "ViewContent", {
    content_name: product.name,
    content_category: product.category || "Uncategorized",
    content_ids: [product.id],
    value: product.price || 0,
    currency: "NGN",
  });

  // TikTok Pixel ViewContent
  ttq(["track", "ViewContent", {
    content_id: String(product.id),
    content_name: product.name,
    content_category: product.category || "Uncategorized",
    value: product.price || 0,
    currency: "NGN",
  }]);

  // MongoDB ViewContent
  trackToMongoDB({
    eventType: "ViewContent",
    ...trackingData,
    productId: String(product.id),
    productName: product.name,
    productCategory: product.category,
    value: product.price,
    currency: "NGN",
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track add to cart
 */
export function trackAddToCart(product, quantity = 1) {
  if (typeof window === "undefined" || !product) return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  const value = (product.price || 0) * quantity;

  // GA4 add_to_cart
  gtag("event", "add_to_cart", {
    currency: "NGN",
    value: value,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        category: product.category || "Uncategorized",
        price: product.price || 0,
        quantity: quantity,
      },
    ],
  });

  // Meta Pixel AddToCart
  fbq("track", "AddToCart", {
    content_name: product.name,
    content_category: product.category || "Uncategorized",
    content_ids: [product.id],
    value: value,
    currency: "NGN",
  });

  // TikTok Pixel AddToCart
  ttq(["track", "AddToCart", {
    content_id: String(product.id),
    content_name: product.name,
    content_category: product.category || "Uncategorized",
    value: value,
    currency: "NGN",
    quantity: quantity,
  }]);

  // MongoDB AddToCart
  trackToMongoDB({
    eventType: "AddToCart",
    ...trackingData,
    productId: String(product.id),
    productName: product.name,
    productCategory: product.category,
    value: value,
    currency: "NGN",
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track initiate checkout
 */
export function trackInitiateCheckout(cart, cartTotal) {
  if (typeof window === "undefined" || !cart || cart.length === 0) return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  const items = cart.map((item) => ({
    item_id: item.id,
    item_name: item.name,
    category: item.category || "Uncategorized",
    price: item.price || 0,
    quantity: item.quantity || 1,
  }));

  // GA4 begin_checkout
  gtag("event", "begin_checkout", {
    currency: "NGN",
    value: cartTotal || 0,
    items: items,
  });

  // Meta Pixel InitiateCheckout
  fbq("track", "InitiateCheckout", {
    content_ids: cart.map((item) => item.id),
    value: cartTotal || 0,
    currency: "NGN",
    num_items: cart.length,
  });

  // TikTok Pixel InitiateCheckout
  ttq(["track", "InitiateCheckout", {
    content_id: cart.map((item) => String(item.id)),
    content_type: "product",
    value: cartTotal || 0,
    currency: "NGN",
  }]);

  // MongoDB InitiateCheckout
  trackToMongoDB({
    eventType: "InitiateCheckout",
    ...trackingData,
    value: cartTotal,
    currency: "NGN",
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track purchase
 */
export function trackPurchase(orderId, cart, cartTotal, eventId = null) {
  if (typeof window === "undefined" || !orderId) return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  const items = cart.map((item) => ({
    item_id: item.id,
    item_name: item.name,
    category: item.category || "Uncategorized",
    price: item.price || 0,
    quantity: item.quantity || 1,
  }));

  // GA4 purchase
  gtag("event", "purchase", {
    transaction_id: orderId,
    currency: "NGN",
    value: cartTotal || 0,
    items: items,
  });

  // Meta Pixel Purchase
  fbq("track", "Purchase", {
    content_ids: cart.map((item) => item.id),
    value: cartTotal || 0,
    currency: "NGN",
    num_items: cart.length,
  });

  // TikTok Pixel Purchase (with event_id for deduplication)
  const tikTokEvent = {
    content_id: cart.map((item) => String(item.id)),
    content_type: "product",
    value: cartTotal || 0,
    currency: "NGN",
  };
  
  if (eventId) {
    tikTokEvent.event_id = eventId;
  }
  
  ttq(["track", "Purchase", tikTokEvent]);

  // MongoDB Purchase
  trackToMongoDB({
    eventType: "Purchase",
    ...trackingData,
    value: cartTotal,
    currency: "NGN",
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track search
 */
export function trackSearch(searchTerm) {
  if (typeof window === "undefined" || !searchTerm) return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  // GA4 search
  gtag("event", "search", {
    search_term: searchTerm,
  });

  // MongoDB Search
  trackToMongoDB({
    eventType: "Search",
    ...trackingData,
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track remove from cart
 */
export function trackRemoveFromCart(product, quantity = 1) {
  if (typeof window === "undefined" || !product) return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  const value = (product.price || 0) * quantity;

  // GA4 remove_from_cart
  gtag("event", "remove_from_cart", {
    currency: "NGN",
    value: value,
    items: [
      {
        item_id: product.id,
        item_name: product.name,
        category: product.category || "Uncategorized",
        price: product.price || 0,
        quantity: quantity,
      },
    ],
  });

  // MongoDB RemoveFromCart
  trackToMongoDB({
    eventType: "RemoveFromCart",
    ...trackingData,
    productId: String(product.id),
    productName: product.name,
    productCategory: product.category,
    value: value,
    currency: "NGN",
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Track WhatsApp click
 */
export function trackWhatsAppClick(product = null) {
  if (typeof window === "undefined") return;

  const trackingData = getTrackingData();
  if (!trackingData) return;

  // Meta Pixel Contact event
  fbq("track", "Contact", {
    content_name: product ? product.name : "WhatsApp Enquiry",
  });

  // MongoDB WhatsAppClick
  trackToMongoDB({
    eventType: "WhatsAppClick",
    ...trackingData,
    productId: product ? String(product.id) : null,
    productName: product ? product.name : null,
    productCategory: product ? product.category : null,
    utmSource: trackingData.utmParams?.utm_source,
    utmMedium: trackingData.utmParams?.utm_medium,
    utmCampaign: trackingData.utmParams?.utm_campaign,
    utmContent: trackingData.utmParams?.utm_content,
    utmTerm: trackingData.utmParams?.utm_term,
  });
}

/**
 * Initialize Meta Pixel (called once on page load)
 */
export function initMetaPixel() {
  if (typeof window === "undefined" || !META_PIXEL_ID) return;

  // Meta Pixel initialization
  fbq("init", META_PIXEL_ID);
  fbq("track", "PageView");
}

/**
 * Initialize TikTok Pixel (called once on page load)
 */
export function initTikTokPixel() {
  if (typeof window === "undefined" || !TIKTOK_PIXEL_ID) return;

  // TikTok Pixel initialization uses queue pattern
  // The script in _app.jsx already handles load() and page()
  // This function is kept for future use if needed
  // The Pixel is already initialized by the script tag
}

/**
 * Track event to MongoDB (non-blocking)
 */
async function trackToMongoDB(eventData) {
  if (typeof window === "undefined") return;

  try {
    // Use navigator.sendBeacon for better reliability on page unload
    const payload = JSON.stringify(eventData);
    
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics/track", new Blob([payload], {
        type: "application/json",
      }));
    } else {
      // Fallback to fetch
      await fetch("/api/analytics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      });
    }
  } catch (error) {
    // Silently fail to avoid disrupting user experience
    console.error("[Analytics] Failed to track to MongoDB:", error);
  }
}

/**
 * Get common tracking data
 */
function getTrackingData() {
  if (typeof window === "undefined") return null;

  // Import dynamically to avoid circular dependencies
  const { getVisitorId, getSessionId, getCachedUTMParams, getReferrer, getDeviceCategory } = require("./visitor-session");

  return {
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    pageUrl: window.location.href,
    referrer: getReferrer(),
    utmParams: getCachedUTMParams(),
    deviceCategory: getDeviceCategory(),
  };
}
