import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import { 
  getSupplierSourceStats, 
  getImportJobStats, 
  getProductDraftStats,
} from "../../../../lib/db/product-intelligence.js";

export default async function handler(req, res) {
  // Verify authentication
  const session = await getServerSession(req, res, authOptions);
  if (!session || !session.user) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Verify admin role
  if (!isAdminEmail(session.user.email)) {
    return res.status(403).json({ error: "Forbidden - Admin access required" });
  }

  if (req.method === "GET") {
    try {
      // Get all stats
      const supplierStats = await getSupplierSourceStats();
      const importJobStats = await getImportJobStats();
      const draftStats = await getProductDraftStats();

      return res.status(200).json({
        suppliers: supplierStats,
        imports: importJobStats,
        drafts: draftStats,
      });
    } catch (error) {
      console.error("Error fetching Product Intelligence overview:", error);
      return res.status(500).json({ error: "Failed to fetch overview stats" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
