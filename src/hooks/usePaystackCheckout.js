import { useState, useCallback } from "react";
import { getVisitorId, getSessionId, getCachedUTMParams, getReferrer, getDeviceCategory } from "../lib/visitor-session";

const PENDING_KEY = "uptora_paystack_pending";

export function getPendingPaymentRef() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(PENDING_KEY);
}

export function clearPendingPaymentRef() {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(PENDING_KEY);
}

/**
 * Server initializes Paystack → browser redirects to hosted checkout.
 */
export function usePaystackCheckout() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const startCheckout = useCallback(async ({ items, address, city, phone }) => {
    setLoading(true);
    setError("");

    try {
      // Get tracking data for server-side purchase tracking
      const visitorId = getVisitorId();
      const sessionId = getSessionId();
      const utmParams = getCachedUTMParams();
      const referrer = getReferrer();
      const deviceCategory = getDeviceCategory();

      const response = await fetch("/api/checkout/paystack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          items, 
          address, 
          city, 
          phone,
          // Pass tracking data in metadata for server-side purchase tracking
          visitorId,
          sessionId,
          pageUrl: typeof window !== "undefined" ? window.location.href : null,
          referrer,
          utmSource: utmParams?.utm_source,
          utmMedium: utmParams?.utm_medium,
          utmCampaign: utmParams?.utm_campaign,
          utmContent: utmParams?.utm_content,
          utmTerm: utmParams?.utm_term,
          deviceCategory,
        }),
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload.error || "Could not start checkout.");
      }

      if (payload.demo) {
        return { demo: true, ...payload };
      }

      if (!payload.authorizationUrl || !payload.reference) {
        throw new Error("Paystack did not return a checkout URL. Check your live API keys on Vercel.");
      }

      sessionStorage.setItem(PENDING_KEY, payload.reference);
      window.location.assign(payload.authorizationUrl);
      return { skipSuccess: true, ...payload };
    } catch (err) {
      const message = err.message || "Checkout failed.";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { startCheckout, loading, error, setError };
}

export default usePaystackCheckout;
