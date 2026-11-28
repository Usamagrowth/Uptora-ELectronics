import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import { createSupplierSource } from "../../../../lib/db/product-intelligence.js";
import { getCategories } from "../../../../lib/db/products.js";
import { createPricingRule } from "../../../../lib/db/product-intelligence.js";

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

  if (req.method === "POST") {
    try {
      const { action } = req.body;

      if (action === "seed_suppliers") {
        // Create initial suppliers
        const suppliers = [
          {
            name: "Top Success",
            websiteUrl: "https://topsuccess.com.ng",
            approvedDomains: ["topsuccess.com.ng", "topsuccess.com"],
            supportedCategories: ["Smartphones", "Laptops", "Accessories", "Home Appliances"],
            permissionStatus: "pending",
            isActive: true,
            enabledImportMethods: ["category_page", "product_page", "csv", "excel"],
            notes: "Major electronics supplier in Nigeria. Requires authorization for data access.",
          },
          {
            name: "Colors by Fouani",
            websiteUrl: "https://colorsbyfouani.com",
            approvedDomains: ["colorsbyfouani.com"],
            supportedCategories: ["Televisions", "Home Appliances", "Refrigerators", "Washing Machines"],
            permissionStatus: "pending",
            isActive: true,
            enabledImportMethods: ["category_page", "product_page", "csv", "excel"],
            notes: "Home appliances supplier. Requires authorization for data access.",
          },
        ];

        const createdSuppliers = [];
        for (const supplier of suppliers) {
          try {
            const created = await createSupplierSource(supplier);
            createdSuppliers.push(created);
          } catch (error) {
            console.error(`Error creating supplier ${supplier.name}:`, error);
          }
        }

        return res.status(200).json({ 
          success: true, 
          message: `Created ${createdSuppliers.length} suppliers`,
          suppliers: createdSuppliers
        });
      }

      if (action === "seed_pricing_rules") {
        // Get existing categories
        const categories = await getCategories();
        const validCategories = categories.filter(c => c !== "All");

        // Create pricing rules for categories
        const rules = [
          { category: "Smartphones", markupType: "percentage", markupValue: 5, minimumProfitAmount: 5000, minimumProfitMargin: 5 },
          { category: "Laptops", markupType: "percentage", markupValue: 7, minimumProfitAmount: 10000, minimumProfitMargin: 5 },
          { category: "Accessories", markupType: "percentage", markupValue: 15, minimumProfitAmount: 1000, minimumProfitMargin: 10 },
          { category: "Home Appliances", markupType: "percentage", markupValue: 8, minimumProfitAmount: 5000, minimumProfitMargin: 5 },
          { category: "Televisions", markupType: "percentage", markupValue: 8, minimumProfitAmount: 10000, minimumProfitMargin: 5 },
          { category: "Refrigerators", markupType: "percentage", markupValue: 8, minimumProfitAmount: 15000, minimumProfitMargin: 5 },
          { category: "Washing Machines", markupType: "percentage", markupValue: 8, minimumProfitAmount: 10000, minimumProfitMargin: 5 },
          { category: "Solar Products", markupType: "manual", markupValue: 0, minimumProfitAmount: 0, minimumProfitMargin: 0 },
        ];

        const createdRules = [];
        for (const rule of rules) {
          // Only create rule if category exists
          if (validCategories.includes(rule.category)) {
            try {
              const created = await createPricingRule({
                ...rule,
                createdBy: session.user.email,
              });
              createdRules.push(created);
            } catch (error) {
              console.error(`Error creating pricing rule for ${rule.category}:`, error);
            }
          }
        }

        return res.status(200).json({ 
          success: true, 
          message: `Created ${createdRules.length} pricing rules`,
          rules: createdRules
        });
      }

      if (action === "seed_all") {
        // Seed both suppliers and pricing rules directly (no self-call)
        const suppliersResult = {
          suppliers: [],
          rules: []
        };
        
        // Seed suppliers
        const supplierData = [
          {
            name: "Top Success",
            websiteUrl: "https://topsuccess.com.ng",
            approvedDomains: ["topsuccess.com.ng", "topsuccess.com"],
            supportedCategories: ["Smartphones", "Laptops", "Accessories", "Home Appliances"],
            permissionStatus: "pending",
            isActive: true,
            enabledImportMethods: ["category_page", "product_page", "csv", "excel"],
            notes: "Major electronics supplier in Nigeria. Requires authorization for data access.",
          },
          {
            name: "Colors by Fouani",
            websiteUrl: "https://colorsbyfouani.com",
            approvedDomains: ["colorsbyfouani.com"],
            supportedCategories: ["Televisions", "Home Appliances", "Refrigerators", "Washing Machines"],
            permissionStatus: "pending",
            isActive: true,
            enabledImportMethods: ["category_page", "product_page", "csv", "excel"],
            notes: "Home appliances supplier. Requires authorization for data access.",
          },
        ];

        for (const supplier of supplierData) {
          try {
            const created = await createSupplierSource(supplier);
            suppliersResult.suppliers.push(created);
          } catch (error) {
            console.error(`Error creating supplier ${supplier.name}:`, error);
          }
        }

        // Seed pricing rules
        const categories = await getCategories();
        const validCategories = categories.filter(c => c !== "All");
        const rules = [
          { category: "Smartphones", markupType: "percentage", markupValue: 5, minimumProfitAmount: 5000, minimumProfitMargin: 5 },
          { category: "Laptops", markupType: "percentage", markupValue: 7, minimumProfitAmount: 10000, minimumProfitMargin: 5 },
          { category: "Accessories", markupType: "percentage", markupValue: 15, minimumProfitAmount: 1000, minimumProfitMargin: 10 },
          { category: "Home Appliances", markupType: "percentage", markupValue: 8, minimumProfitAmount: 5000, minimumProfitMargin: 5 },
          { category: "Televisions", markupType: "percentage", markupValue: 8, minimumProfitAmount: 10000, minimumProfitMargin: 5 },
          { category: "Refrigerators", markupType: "percentage", markupValue: 8, minimumProfitAmount: 15000, minimumProfitMargin: 5 },
          { category: "Washing Machines", markupType: "percentage", markupValue: 8, minimumProfitAmount: 10000, minimumProfitMargin: 5 },
          { category: "Solar Products", markupType: "manual", markupValue: 0, minimumProfitAmount: 0, minimumProfitMargin: 0 },
        ];

        for (const rule of rules) {
          if (validCategories.includes(rule.category)) {
            try {
              const created = await createPricingRule({
                ...rule,
                createdBy: session.user.email,
              });
              suppliersResult.rules.push(created);
            } catch (error) {
              console.error(`Error creating pricing rule for ${rule.category}:`, error);
            }
          }
        }

        return res.status(200).json({
          success: true,
          message: "Seeded suppliers and pricing rules",
          suppliers: suppliersResult.suppliers,
          rules: suppliersResult.rules,
        });
      }

      return res.status(400).json({ error: "Invalid action" });
    } catch (error) {
      console.error("Error seeding data:", error);
      return res.status(500).json({ error: "Failed to seed data" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
