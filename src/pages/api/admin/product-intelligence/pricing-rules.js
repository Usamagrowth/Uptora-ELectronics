import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import {
  createPricingRule,
  getPricingRules,
  getPricingRuleById,
  updatePricingRule,
  deletePricingRule,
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
        // Get single pricing rule
        const rule = await getPricingRuleById(id);
        if (!rule) {
          return res.status(404).json({ error: "Pricing rule not found" });
        }
        return res.status(200).json(rule);
      } else {
        // Get all pricing rules
        const rules = await getPricingRules(req.query);
        return res.status(200).json(rules);
      }
    } catch (error) {
      console.error("Error fetching pricing rules:", error);
      return res.status(500).json({ error: "Failed to fetch pricing rules" });
    }
  }

  if (req.method === "POST") {
    try {
      const rule = await createPricingRule({
        ...req.body,
        createdBy: session.user.email,
      });
      return res.status(201).json(rule);
    } catch (error) {
      console.error("Error creating pricing rule:", error);
      return res.status(500).json({ error: "Failed to create pricing rule" });
    }
  }

  if (req.method === "PUT") {
    if (!id) {
      return res.status(400).json({ error: "Pricing rule ID required" });
    }

    try {
      const rule = await updatePricingRule(id, req.body);
      if (!rule) {
        return res.status(404).json({ error: "Pricing rule not found" });
      }
      return res.status(200).json(rule);
    } catch (error) {
      console.error("Error updating pricing rule:", error);
      return res.status(500).json({ error: "Failed to update pricing rule" });
    }
  }

  if (req.method === "DELETE") {
    if (!id) {
      return res.status(400).json({ error: "Pricing rule ID required" });
    }

    try {
      const deleted = await deletePricingRule(id);
      if (!deleted) {
        return res.status(404).json({ error: "Pricing rule not found" });
      }
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting pricing rule:", error);
      return res.status(500).json({ error: "Failed to delete pricing rule" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
