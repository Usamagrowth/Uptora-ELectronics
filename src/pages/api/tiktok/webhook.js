/**
 * TikTok Events API Webhook Handler
 * Receives callbacks from TikTok for event delivery confirmation
 * 
 * Documentation: https://developers.tiktok.com/doc/tiktok-events-api/
 */

export default async function handler(req, res) {
  // Only accept POST requests
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const body = req.body;

    // Validate TikTok webhook signature if provided
    // (TikTok may send a signature for security verification)
    // Implementation depends on TikTok's specific signature format

    console.log("[TikTok Webhook] Received callback:", {
      eventType: body.event_type || "unknown",
      timestamp: body.timestamp,
    });

    // Return 200 OK to acknowledge receipt
    // TikTok expects a 200 response to confirm delivery
    return res.status(200).json({ success: true });
  } catch (error) {
    console.error("[TikTok Webhook] Error:", error);
    // Still return 200 to avoid retry storms, but log the error
    return res.status(200).json({ success: true, error: "Logged" });
  }
}
