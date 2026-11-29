import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../lib/auth-options";
import { isAdminEmail } from "../../../lib/admin";
import { getCategories, getSubcategories, getBrands } from "../../../lib/db/products";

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
      const { type, category } = req.query;

      if (type === "categories") {
        const categories = await getCategories();
        return res.status(200).json({ categories });
      }

      if (type === "subcategories") {
        const subcategories = await getSubcategories(category);
        return res.status(200).json({ subcategories });
      }

      if (type === "brands") {
        const brands = await getBrands();
        return res.status(200).json({ brands });
      }

      if (type === "all") {
        const categories = await getCategories();
        const brands = await getBrands();
        return res.status(200).json({ categories, brands });
      }

      return res.status(400).json({ error: "Invalid type parameter" });
    } catch (error) {
      console.error("Error fetching taxonomy:", error);
      return res.status(500).json({ error: "Failed to fetch taxonomy data" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
