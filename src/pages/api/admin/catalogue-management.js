import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth-options";
import { isAdminEmail } from "../../../lib/admin";
import {
  archiveProducts,
  unpublishProducts,
  publishProducts,
  restoreProducts,
  getArchivedProducts,
  getProductsByStatus,
  getAllProducts,
} from "../../../lib/db/products";

export default async function handler(req, res) {
  // Verify authentication
  const session = await getServerSession(req, res, authOptions);
  if (!session) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Verify admin role
  if (!isAdminEmail(session.user.email)) {
    return res.status(403).json({ error: "Forbidden - Admin access required" });
  }

  if (req.method === "GET") {
    try {
      const { status, limit = 50, skip = 0 } = req.query;
      
      if (status === "archived") {
        const result = await getArchivedProducts({ limit: parseInt(limit), skip: parseInt(skip) });
        return res.status(200).json(result);
      }
      
      if (status === "published" || status === "unpublished") {
        const result = await getProductsByStatus(status, { limit: parseInt(limit), skip: parseInt(skip) });
        return res.status(200).json(result);
      }
      
      // Default: return all products with archive status
      const { products, total } = await getAllProducts(
        {},
        { limit: parseInt(limit), skip: parseInt(skip) }
      );
      return res.status(200).json({ products, total, limit, skip });
    } catch (error) {
      console.error("Error fetching catalogue:", error);
      return res.status(500).json({ error: "Failed to fetch catalogue" });
    }
  }

  if (req.method === "POST") {
    try {
      const { action, productIds, archiveReason } = req.body;
      
      if (!action || !productIds || !Array.isArray(productIds)) {
        return res.status(400).json({ error: "Invalid request" });
      }

      let result;
      
      switch (action) {
        case "archive":
          result = await archiveProducts(productIds, session.user.email, archiveReason || "");
          break;
        
        case "unpublish":
          result = await unpublishProducts(productIds);
          break;
        
        case "publish":
          result = await publishProducts(productIds);
          break;
        
        case "restore":
          result = await restoreProducts(productIds);
          break;
        
        default:
          return res.status(400).json({ error: "Invalid action" });
      }

      return res.status(200).json({ success: true, result });
    } catch (error) {
      console.error("Error managing catalogue:", error);
      return res.status(500).json({ error: "Failed to manage catalogue" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
