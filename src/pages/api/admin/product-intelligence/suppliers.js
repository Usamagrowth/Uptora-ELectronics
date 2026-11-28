import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import {
  createSupplierSource,
  getSupplierSources,
  getSupplierSourceById,
  updateSupplierSource,
  deleteSupplierSource,
  bulkDeleteSupplierSources,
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

  const { id } = req.query;

  if (req.method === "GET") {
    try {
      if (id) {
        // Get single supplier
        const supplier = await getSupplierSourceById(id);
        if (!supplier) {
          return res.status(404).json({ error: "Supplier not found" });
        }
        return res.status(200).json(supplier);
      } else {
        // Get all suppliers
        const suppliers = await getSupplierSources(req.query);
        return res.status(200).json(suppliers);
      }
    } catch (error) {
      console.error("Error fetching suppliers:", error);
      return res.status(500).json({ error: "Failed to fetch suppliers" });
    }
  }

  if (req.method === "POST") {
    try {
      const { action, supplierIds } = req.body;

      if (action === "bulk_delete") {
        if (!supplierIds || supplierIds.length === 0) {
          return res.status(400).json({ error: "No supplier IDs provided" });
        }
        const deletedCount = await bulkDeleteSupplierSources(supplierIds);
        return res.status(200).json({ success: true, deletedCount });
      }

      const supplier = await createSupplierSource(req.body);
      return res.status(201).json(supplier);
    } catch (error) {
      console.error("Error processing supplier request:", error);
      return res.status(500).json({ error: "Failed to process request" });
    }
  }

  if (req.method === "PUT") {
    if (!id) {
      return res.status(400).json({ error: "Supplier ID required" });
    }

    try {
      const supplier = await updateSupplierSource(id, req.body);
      if (!supplier) {
        return res.status(404).json({ error: "Supplier not found" });
      }
      return res.status(200).json(supplier);
    } catch (error) {
      console.error("Error updating supplier:", error);
      return res.status(500).json({ error: "Failed to update supplier" });
    }
  }

  if (req.method === "DELETE") {
    if (!id) {
      return res.status(400).json({ error: "Supplier ID required" });
    }

    try {
      const deleted = await deleteSupplierSource(id);
      if (!deleted) {
        return res.status(404).json({ error: "Supplier not found" });
      }
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting supplier:", error);
      return res.status(500).json({ error: "Failed to delete supplier" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
