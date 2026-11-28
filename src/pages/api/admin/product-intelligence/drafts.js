import { getServerSession } from "next-auth/next";
import { authOptions } from "../../../../lib/auth-options";
import { isAdminEmail } from "../../../../lib/admin";
import {
  getProductDrafts,
  getProductDraftById,
  updateProductDraft,
  bulkUpdateProductDraftStatus,
  deleteProductDraft,
  bulkDeleteProductDrafts,
} from "../../../../lib/db/product-intelligence.js";
import { calculatePrice, shouldProtectPrice, calculatePriceDiscrepancy } from "../../../../lib/product-intelligence/pricing-engine.js";
import { enrichProduct } from "../../../../lib/product-intelligence/ai-enrichment.js";
import { createProduct } from "../../../../lib/db/products.js";
import { updateProduct } from "../../../../lib/db/products.js";
import { createPriceHistory } from "../../../../lib/db/product-intelligence.js";
import { getDb } from "../../../../lib/mongodb.js";

// Check if Cloudinary is configured
const isCloudinaryConfigured = () => {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
};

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
        // Get single draft
        const draft = await getProductDraftById(id);
        if (!draft) {
          return res.status(404).json({ error: "Draft not found" });
        }
        return res.status(200).json(draft);
      } else {
        // Get all drafts with filters
        const { drafts, total, limit, skip } = await getProductDrafts(
          req.query.filters || {},
          req.query.options || {}
        );
        return res.status(200).json({ drafts, total, limit, skip });
      }
    } catch (error) {
      console.error("Error fetching drafts:", error);
      return res.status(500).json({ error: "Failed to fetch drafts" });
    }
  }

  if (req.method === "PUT") {
    if (!id) {
      return res.status(400).json({ error: "Draft ID required" });
    }

    try {
      const draft = await updateProductDraft(id, req.body);
      return res.status(200).json(draft);
    } catch (error) {
      console.error("Error updating draft:", error);
      return res.status(500).json({ error: "Failed to update draft" });
    }
  }

  if (req.method === "POST") {
    try {
      const { action, draftIds, singleDraftId } = req.body;

      if (action === "calculate_prices") {
        // Calculate prices for drafts
        const drafts = await getProductDrafts(
          { _id: { $in: draftIds.map(id => id) } },
          { limit: 100 }
        );

        const pricingResults = await Promise.all(
          drafts.drafts.map(draft =>
            calculatePrice(
              {
                supplierPrice: draft.supplierPrice,
                supplierCurrency: draft.supplierCurrency,
              },
              draft.normalizedCategory
            )
          )
        );

        // Update drafts with pricing
        for (let i = 0; i < drafts.drafts.length; i++) {
          await updateProductDraft(drafts.drafts[i]._id, {
            suggestedSellingPrice: pricingResults[i].suggestedSellingPrice,
            estimatedTotalVariableCost: pricingResults[i].estimatedTotalVariableCost,
            estimatedGrossProfit: pricingResults[i].estimatedGrossProfit,
            estimatedContribution: pricingResults[i].estimatedContribution,
            pricingCalculationDetails: pricingResults[i].calculationDetails,
          });
        }

        return res.status(200).json({ success: true, pricingResults });
      }

      if (action === "generate_ai_content") {
        // Generate AI content for drafts
        const draft = await getProductDraftById(singleDraftId);
        if (!draft) {
          return res.status(404).json({ error: "Draft not found" });
        }

        const enriched = await enrichProduct(draft);

        await updateProductDraft(draft._id, {
          aiGeneratedTitle: enriched.aiGeneratedTitle,
          aiGeneratedShortDescription: enriched.aiGeneratedShortDescription,
          aiGeneratedFullDescription: enriched.aiGeneratedFullDescription,
          aiGeneratedSellingPoints: enriched.aiGeneratedSellingPoints,
          seoTitle: enriched.seoTitle,
          metaDescription: enriched.metaDescription,
          suggestedKeywords: enriched.suggestedKeywords,
          imageAltText: enriched.imageAltText,
        });

        return res.status(200).json({ success: true, enriched });
      }

      if (action === "approve") {
        // Approve and publish drafts
        const results = [];

        for (const draftId of draftIds) {
          const draft = await getProductDraftById(draftId);
          if (!draft) continue;

          // Check price protection for existing products
          let finalPrice = draft.suggestedSellingPrice || draft.supplierPrice;
          
          if (draft.existingProductId) {
            const protectPrice = await shouldProtectPrice(finalPrice, draft.normalizedCategory);
            if (protectPrice) {
              // Get existing product to preserve its price
              const db = await getDb();
              const existingProduct = await db.collection("products").findOne({ id: draft.existingProductId });
              if (existingProduct) {
                finalPrice = existingProduct.price;
                
                // Check for price discrepancy
                const discrepancy = calculatePriceDiscrepancy(existingProduct.price, draft.supplierPrice);
                if (discrepancy.hasDiscrepancy) {
                  // Still approve but flag the discrepancy
                  await updateProductDraft(draftId, {
                    reviewStatus: "approved",
                    existingProductId: draft.existingProductId,
                    priceDiscrepancy: discrepancy,
                  });
                  results.push({ 
                    draftId, 
                    productId: draft.existingProductId, 
                    success: true, 
                    warning: discrepancy.warning 
                  });
                  continue;
                }
              }
            }
          }

          // Create or update product using existing schema
          const productData = {
            name: draft.aiGeneratedTitle || draft.normalizedName,
            brand: draft.normalizedBrand,
            category: draft.normalizedCategory,
            subcategory: draft.normalizedSubcategory,
            price: finalPrice,
            image: draft.mainImageRef,
            images: [draft.mainImageRef, ...draft.additionalImageRefs].filter(Boolean),
            description: draft.aiGeneratedFullDescription || draft.aiGeneratedShortDescription || "",
            specifications: draft.specifications,
            warranty: draft.warranty,
            stock: draft.availability === "in_stock" ? 10 : 0,
            inStock: draft.availability === "in_stock",
            // Set isPublished based on draft status - new products start unpublished
            isPublished: draft.existingProductId ? true : false,
            isArchived: false,
          };

          let product;
          if (draft.existingProductId) {
            // Update existing product
            product = await updateProduct(draft.existingProductId, productData);
          } else {
            // Create new product (unpublished by default)
            product = await createProduct(productData);
          }

          // Create price history
          if (draft.suggestedSellingPrice) {
            await createPriceHistory({
              productId: product.id,
              productName: product.name,
              previousPrice: draft.existingProductId ? draft.suggestedSellingPrice : 0,
              newPrice: product.price,
              sourcePrice: draft.supplierPrice,
              sourceId: draft.externalProductId,
              changeReason: "import_approval",
              actor: session.user.email,
              actorType: "admin",
            });
          }

          // Update draft status
          await updateProductDraft(draftId, {
            reviewStatus: draft.existingProductId ? "published" : "approved",
            existingProductId: product.id,
          });

          results.push({ 
            draftId, 
            productId: product.id, 
            success: true,
            isNewProduct: !draft.existingProductId,
            isPublished: product.isPublished
          });
        }

        return res.status(200).json({ success: true, results });
      }

      if (action === "reject") {
        await bulkUpdateProductDraftStatus(draftIds, "rejected");
        return res.status(200).json({ success: true });
      }

      if (action === "archive") {
        await bulkUpdateProductDraftStatus(draftIds, "archived");
        return res.status(200).json({ success: true });
      }

      if (action === "bulk_delete") {
        if (!confirm("Are you sure you want to delete the selected drafts? This action cannot be undone.")) {
          return res.status(400).json({ error: "Delete cancelled" });
        }
        const deletedCount = await bulkDeleteProductDrafts(draftIds);
        return res.status(200).json({ success: true, deletedCount });
      }

      if (action === "upload_image") {
        if (!isCloudinaryConfigured()) {
          return res.status(400).json({
            error: "Cloudinary is not configured. Please add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to your environment variables."
          });
        }

        const { file } = req.body;

        if (!file) {
          return res.status(400).json({ error: "No file provided" });
        }

        // Validate file type
        const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
        if (!allowedTypes.includes(file.type)) {
          return res.status(400).json({
            error: "Invalid file type. Only JPEG, PNG, WebP, and GIF are allowed."
          });
        }

        // Validate file size (max 5MB)
        const maxSize = 5 * 1024 * 1024;
        if (file.size > maxSize) {
          return res.status(400).json({ error: "File size exceeds 5MB limit" });
        }

        // Upload to Cloudinary
        const cloudinary = require("cloudinary").v2;
        
        cloudinary.config({
          cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
          api_key: process.env.CLOUDINARY_API_KEY,
          api_secret: process.env.CLOUDINARY_API_SECRET,
        });

        return new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream(
            {
              resource_type: "image",
              folder: "uptora-products",
              transformation: [
                { quality: "auto", fetch_format: "auto" },
                { width: 1200, height: 1200, crop: "limit" },
              ],
            },
            (error, result) => {
              if (error) {
                console.error("[Cloudinary upload error]", error);
                reject(res.status(500).json({ error: "Failed to upload image to Cloudinary" }));
              } else {
                resolve(res.status(200).json({
                  success: true,
                  url: result.secure_url,
                  publicId: result.public_id,
                  width: result.width,
                  height: result.height,
                }));
              }
            }
          ).end(file.buffer);
        });
      }

      return res.status(400).json({ error: "Invalid action" });
    } catch (error) {
      console.error("Error processing draft action:", error);
      return res.status(500).json({ error: "Failed to process action", details: error.message });
    }
  }

  if (req.method === "DELETE") {
    if (!id) {
      return res.status(400).json({ error: "Draft ID required" });
    }

    try {
      const deleted = await deleteProductDraft(id);
      if (!deleted) {
        return res.status(404).json({ error: "Draft not found" });
      }
      return res.status(200).json({ success: true });
    } catch (error) {
      console.error("Error deleting draft:", error);
      return res.status(500).json({ error: "Failed to delete draft" });
    }
  }

  return res.status(405).json({ error: "Method not allowed" });
}
