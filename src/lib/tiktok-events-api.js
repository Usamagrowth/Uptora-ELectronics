/**
 * TikTok Events API Server-Side Integration
 * Sends server-side events to TikTok for enhanced matching and reliability
 * 
 * IMPORTANT: Keep access token server-side only. Never expose via NEXT_PUBLIC_
 */

const TIKTOK_EVENTS_API_ACCESS_TOKEN = process.env.TIKTOK_EVENTS_API_ACCESS_TOKEN;
const TIKTOK_PIXEL_ID = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID;

/**
 * Send event to TikTok Events API
 * @param {Object} eventData - Event data to send
 * @returns {Promise<Object>} - API response
 */
export async function sendTikTokEvent(eventData) {
  if (!TIKTOK_EVENTS_API_ACCESS_TOKEN) {
    console.warn("[TikTok Events API] Access token not configured. Event not sent.");
    return { success: false, error: "Access token not configured" };
  }

  if (!TIKTOK_PIXEL_ID) {
    console.warn("[TikTok Events API] Pixel ID not configured. Event not sent.");
    return { success: false, error: "Pixel ID not configured" };
  }

  try {
    const response = await fetch("https://business-api.tiktok.com/open_api/v1.3/pixel/events/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Access-Token": TIKTOK_EVENTS_API_ACCESS_TOKEN,
      },
      body: JSON.stringify({
        pixel_code: TIKTOK_PIXEL_ID,
        events: [eventData],
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("[TikTok Events API] Error:", data);
      return { success: false, error: data };
    }

    return { success: true, data };
  } catch (error) {
    console.error("[TikTok Events API] Request failed:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Generate a stable event ID for deduplication
 * Uses payment reference for Purchase events to ensure idempotency
 * @param {string} paymentReference - Unique payment reference
 * @returns {string} - Stable event ID
 */
export function generateEventId(paymentReference) {
  // Use the payment reference as the base for a stable event ID
  // This ensures that both browser and server events use the same ID
  return `${paymentReference}_tiktok`;
}

/**
 * Send Purchase event to TikTok Events API
 * Called server-side after successful payment verification
 * @param {Object} params - Purchase parameters
 * @returns {Promise<Object>} - API response
 */
export async function sendTikTokPurchaseEvent({
  paymentReference,
  orderId,
  cart,
  cartTotal,
  customerEmail,
  customerName,
  visitorId,
  sessionId,
}) {
  const eventId = generateEventId(paymentReference);

  const content = cart.map((item) => ({
    content_id: String(item.id),
    content_name: item.name,
    content_category: item.category || "Uncategorized",
    price: item.price || 0,
    quantity: item.quantity || 1,
  }));

  const eventData = {
    event_id: eventId,
    event_name: "Purchase",
    event_time: Math.floor(Date.now() / 1000),
    context: {
      ad: {
        callback: `${process.env.NEXTAUTH_URL || "https://uptoraelectronics.com"}/api/tiktok/webhook`,
      },
    },
    properties: {
      content: content,
      value: cartTotal || 0,
      currency: "NGN",
      order_id: orderId,
    },
  };

  // Add Advanced Matching data if available (only safe customer data)
  if (customerEmail) {
    eventData.context.user = {
      external_id: visitorId || null,
      email: customerEmail,
      phone: null, // Not collected by default
    };
  }

  return await sendTikTokEvent(eventData);
}

/**
 * Send ViewContent event to TikTok Events API (optional, server-side)
 * Can be used for enhanced matching on product views
 * @param {Object} params - ViewContent parameters
 * @returns {Promise<Object>} - API response
 */
export async function sendTikTokViewContentEvent({
  productId,
  productName,
  productCategory,
  price,
  visitorId,
  sessionId,
  customerEmail,
}) {
  const eventId = `${productId}_${Date.now()}_tiktok`;

  const eventData = {
    event_id: eventId,
    event_name: "ViewContent",
    event_time: Math.floor(Date.now() / 1000),
    properties: {
      content: [
        {
          content_id: String(productId),
          content_name: productName,
          content_category: productCategory || "Uncategorized",
          price: price || 0,
          quantity: 1,
        },
      ],
      value: price || 0,
      currency: "NGN",
    },
  };

  // Add Advanced Matching data if available
  if (customerEmail) {
    eventData.context = {
      user: {
        external_id: visitorId || null,
        email: customerEmail,
      },
    };
  }

  return await sendTikTokEvent(eventData);
}
