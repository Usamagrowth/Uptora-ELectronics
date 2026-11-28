import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import {
  createImportMappingTemplate,
  getImportMappingTemplates,
  getImportMappingTemplateById,
  updateImportMappingTemplate,
  deleteImportMappingTemplate,
  getImportMappingTemplateForSupplier,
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
        // Get single template
        const template = await getImportMappingTemplateById(id);
        if (!template) {
          return res.status(404).json({ error: "Mapping template not found" });
        }
        return res.status(200).json(template);
      } else if (req.query.supplierId && req.query.importMethod) {
        // Get template for supplier and method
        const template = await getImportMappingTemplateForSupplier(
          req.query.supplierId,
          req.query.importMethod
        );
        return res.status(200).json(template);
      } else {
        // Get all templates
        const templates = await getImportMappingTemplates(req.query);
        return res.status(200).json(templates);
      }
    } catch (error) {
      console.error("Error fetching mapping templates:", error);
      return res.status(500).json({ error: "Failed to fetch mapping templates" });
    }
  }

  if (req.method === "POST") {
    try {
      const template = await createImportMappingTemplate({
        ...req.body,
        createdBy: session.user.email,
      });
      return res.status(201).json(template);
    } catch (error) {
      console.error("Error creating mapping template:", error);
      return res.status(500).json({ error: "Failed to create mapping template" });
    }
  }

  if (req.method === "PUT") {
    if (!id) {
      return res.status(400).json({ error: "Mapping template ID required" });
    }

    try {
      const template = await updateImportMappingTemplate(id, req.body);
      if (!template) {
        return res.status(404).json({ error: "Mapping template not found" });
      }
      return res.status(200).json(template);
    } catch (error) {
      console.error("Error updating mapping template:", error);
      return res.status(500).json({ error: "Failed to update mapping template" });
    }
  }

  if (req.method === "DELETE") {
    if (!id) {
      return res.status(400).json({ error: "Mapping template ID required" });
    }

    try {
      const deleted = await deleteImportMappingTemplate(id);
      if (!deleted) {
        return res.status(404).json({ error: "Mapping template not found" });
      }
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting mapping template:", error);
      return res.status(500).json({ error: "Failed to delete mapping template" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
