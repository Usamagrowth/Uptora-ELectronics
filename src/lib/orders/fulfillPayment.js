import { validateAndPriceCart } from "../cart";
import { createOrder, findOrderByPaymentReference } from "../db/orders";
import { sendOrderEmails } from "../email";
import { createEvent } from "../db/analytics";
import { sendTikTokPurchaseEvent } from "../tiktok-events-api";

function parseMetadataCart(metadata = {}) {
  try {
    if (typeof metadata.cart === "string") {
      return JSON.parse(metadata.cart);
    }
    return [];
  } catch {
    return [];
  }
}

/**
 * Idempotent order fulfillment after Paystack charge.success.
 * Used by the webhook and the post-checkout verify endpoint.
 */
export async function fulfillPaystackPayment({ data }) {
  const paymentReference = data.reference;
  const metadata = data.metadata || {};

  const existing = await findOrderByPaymentReference(paymentReference);
  if (existing) {
    return { order: existing, duplicate: true };
  }

  const cartPayload = parseMetadataCart(metadata);
  const { validatedItems, totalAmount } = validateAndPriceCart(cartPayload);

  const paidAmount = data.amount / 100;
  if (Math.abs(paidAmount - totalAmount) > 0.01) {
    throw new Error(`Payment amount mismatch for ${paymentReference}`);
  }

  const customerEmail =
    data.customer?.email || metadata.customerEmail || metadata.email || "";
  const customerName = metadata.customerName || "Customer";

  const order = await createOrder({
    userId: metadata.userId ? String(metadata.userId) : null,
    customerName,
    customerEmail,
    items: validatedItems,
    totalAmount,
    paymentReference,
    status: "Paid",
    deliveryStatus: "Pending",
    address: metadata.shippingAddress || "",
    city: metadata.shippingCity || "",
    phone: metadata.shippingPhone || "",
  });

  await sendOrderEmails({ order, customerEmail, customerName });

  // Track purchase to MongoDB (server-side)
  try {
    // Extract visitor/session IDs from metadata if available
    const visitorId = metadata.visitorId || null;
    const sessionId = metadata.sessionId || null;
    const pageUrl = metadata.pageUrl || null;
    const referrer = metadata.referrer || null;

    if (visitorId && sessionId) {
      await createEvent({
        eventType: "Purchase",
        visitorId,
        sessionId,
        pageUrl: pageUrl || "https://uptoraelectronics.com/checkout",
        referrer,
        value: totalAmount,
        currency: "NGN",
        utmSource: metadata.utmSource || null,
        utmMedium: metadata.utmMedium || null,
        utmCampaign: metadata.utmCampaign || null,
        utmContent: metadata.utmContent || null,
        utmTerm: metadata.utmTerm || null,
        deviceCategory: metadata.deviceCategory || null,
      });
    }
  } catch (error) {
    // Log error but don't fail the order creation
    console.error("[fulfillPayment] Failed to track purchase to MongoDB:", error);
  }

  // Send TikTok Purchase event via Events API (server-side)
  try {
    await sendTikTokPurchaseEvent({
      paymentReference,
      orderId: order._id.toString(),
      cart: validatedItems,
      cartTotal: totalAmount,
      customerEmail,
      customerName,
      visitorId: metadata.visitorId || null,
      sessionId: metadata.sessionId || null,
    });
  } catch (error) {
    // Log error but don't fail the order creation
    console.error("[fulfillPayment] Failed to send TikTok Purchase event:", error);
  }

  return { order, duplicate: false };
}
