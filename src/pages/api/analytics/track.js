import { createEvent, ensureAnalyticsIndexes } from "../../../lib/db/analytics";

/**
 * Public API for tracking analytics events
 * Accepts events from client-side without authentication
 * Rate limiting and validation should be added in production
 */
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const {
      eventType,
      visitorId,
      sessionId,
      pageUrl,
      referrer,
      productId,
      productName,
      productCategory,
      value,
      currency,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      utmTerm,
      deviceCategory,
    } = req.body;

    // Validate required fields
    if (!eventType || !visitorId || !sessionId || !pageUrl) {
      return res.status(400).json({
        error: "Missing required fields: eventType, visitorId, sessionId, pageUrl",
      });
    }

    // Validate event type
    const validEventTypes = [
      "PageView",
      "ViewContent",
      "AddToCart",
      "RemoveFromCart",
      "ViewCart",
      "InitiateCheckout",
      "Purchase",
      "WhatsAppClick",
      "Search",
    ];

    if (!validEventTypes.includes(eventType)) {
      return res.status(400).json({ error: "Invalid event type" });
    }

    // Ensure indexes exist
    await ensureAnalyticsIndexes();

    // Create event
    const event = await createEvent({
      eventType,
      visitorId,
      sessionId,
      pageUrl,
      referrer,
      productId,
      productName,
      productCategory,
      value,
      currency,
      utmSource,
      utmMedium,
      utmCampaign,
      utmContent,
      utmTerm,
      deviceCategory,
    });

    return res.status(201).json({ success: true, event });
  } catch (error) {
    console.error("[analytics/track]", error);
    return res.status(500).json({ error: "Failed to track event" });
  }
}
