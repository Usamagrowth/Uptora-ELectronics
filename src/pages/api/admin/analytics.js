import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth-options";
import { isAdminEmail } from "../../../lib/admin";
import {
  getOverviewMetrics,
  getTrafficSources,
  getUTMCampaigns,
  getProductPerformance,
  getDailyMetrics,
  ensureAnalyticsIndexes,
} from "../../../lib/db/analytics";
import { getAllOrders } from "../../../lib/db/orders";

/**
 * Admin-only analytics reporting API
 */
export default async function handler(req, res) {
  const session = await getServerSession(req, res, authOptions);
  
  if (!session || !isAdminEmail(session.user.email)) {
    return res.status(403).json({ error: "Admin access required" });
  }

  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { startDate, endDate, metric } = req.query;

    // Default to last 30 days if no date range provided
    const end = endDate ? new Date(endDate) : new Date();
    const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Ensure indexes exist
    await ensureAnalyticsIndexes();

    let data;

    switch (metric) {
      case "overview":
        data = await getOverviewMetrics(start, end);
        break;

      case "traffic":
        data = await getTrafficSources(start, end);
        break;

      case "utm":
        data = await getUTMCampaigns(start, end);
        break;

      case "products":
        const limit = parseInt(req.query.limit) || 20;
        data = await getProductPerformance(start, end, limit);
        break;

      case "daily":
        data = await getDailyMetrics(start, end);
        break;

      case "revenue":
        // Get historical revenue from orders (supplements analytics data)
        const orders = await getAllOrders();
        const filteredOrders = orders.filter(
          (order) => {
            const orderDate = new Date(order.createdAt);
            return orderDate >= start && orderDate <= end && order.status === "Paid";
          }
        );
        
        const totalRevenue = filteredOrders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);
        const paidOrders = filteredOrders.length;
        const averageOrderValue = paidOrders > 0 ? totalRevenue / paidOrders : 0;

        data = {
          totalRevenue,
          paidOrders,
          averageOrderValue,
        };
        break;

      default:
        return res.status(400).json({ error: "Invalid metric type" });
    }

    return res.status(200).json({
      success: true,
      metric,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      data,
    });
  } catch (error) {
    console.error("[admin/analytics]", error);
    return res.status(500).json({ error: error.message || "Failed to fetch analytics" });
  }
}
