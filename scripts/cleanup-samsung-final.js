/**
 * Comprehensive Samsung Catalogue Cleanup
 * Fix slugs, remove duplicates, ensure exactly 99 variants + 3 legacy
 */

import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "uptora-electronics";

async function cleanupCatalogue() {
  if (!uri) {
    console.error("MONGODB_URI is not set in .env file");
    process.exit(1);
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();
    console.log("Connected to MongoDB");

    const db = client.db(dbName);
    const productsCollection = db.collection("products");

    // Phase 1: Remove duplicates first - keep one per model/storage/condition
    console.log("\n=== PHASE 1: REMOVING DUPLICATES ===");

    const allSamsung = await productsCollection
      .find({ brand: "Samsung" })
      .sort({ id: 1 })
      .toArray();

    console.log(`Total Samsung products before cleanup: ${allSamsung.length}`);

    // Group by (model, storage, condition) - normalize name format
    const grouped = {};
    for (const product of allSamsung) {
      // Extract key from name
      const match = product.name.match(/(.+?) \((\d+GB)\) - (.+)/);
      if (match) {
        const model = match[1].trim();
        const storage = match[2];
        const condition = match[3];
        const key = `${model}|${storage}|${condition}`;
        
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key].push(product);
      }
    }

    let duplicatesRemoved = 0;
    for (const [key, products] of Object.entries(grouped)) {
      if (products.length > 1) {
        // Sort by: unpublished > archived > published, then by ID
        products.sort((a, b) => {
          // Prefer unpublished (new) over archived (old)
          if (!a.isArchived && b.isArchived) return -1;
          if (a.isArchived && !b.isArchived) return 1;
          // Then by ID (keep lower ID)
          return a.id - b.id;
        });

        const toKeep = products[0];
        const toRemove = products.slice(1);

        console.log(`\nDuplicate group: ${key}`);
        console.log(`  Keeping: ID ${toKeep.id} (${toKeep.isArchived ? 'Archived' : 'Unpublished'})`);
        
        for (const remove of toRemove) {
          await productsCollection.deleteOne({ _id: remove._id });
          console.log(`  Removed: ID ${remove.id} (${remove.isArchived ? 'Archived' : 'Unpublished'})`);
          duplicatesRemoved++;
        }
      }
    }

    console.log(`\nRemoved ${duplicatesRemoved} duplicate products`);

    // Phase 2: Fix slugs with "GBGB"
    console.log("\n=== PHASE 2: FIXING SLUGS ===");
    
    const productsWithBadSlugs = await productsCollection.find({
      slug: { $regex: /gbgb/ }
    }).toArray();

    console.log(`Found ${productsWithBadSlugs.length} products with "gbgb" in slug`);

    for (const product of productsWithBadSlugs) {
      const oldSlug = product.slug;
      const newSlug = oldSlug.replace(/gbgb/gi, "gb");
      
      await productsCollection.updateOne(
        { _id: product._id },
        {
          $set: {
            slug: newSlug,
            image: product.image.replace(/gbgb/gi, "gb"),
            images: product.images.map(img => img.replace(/gbgb/gi, "gb")),
            updatedAt: new Date()
          }
        }
      );
      
      console.log(`✓ Fixed slug: ${oldSlug} → ${newSlug}`);
    }

    // Phase 3: Verify final count
    const finalSamsung = await productsCollection.countDocuments({ brand: "Samsung" });
    console.log(`\nFinal Samsung product count: ${finalSamsung}`);

    // Expected: 99 variants + 3 legacy (S8, S9, S9+) = 102
    if (finalSamsung !== 102) {
      console.log(`⚠️  Expected 102 products (99 variants + 3 legacy), got ${finalSamsung}`);
    } else {
      console.log(`✓ Correct count: 99 variants + 3 legacy = 102`);
    }

    // Phase 4: List all products by series
    console.log("\n=== PHASE 4: FINAL PRODUCT LIST ===");
    
    const finalProducts = await productsCollection
      .find({ brand: "Samsung" })
      .sort({ name: 1 })
      .toArray();

    const bySeries = {};
    for (const p of finalProducts) {
      let series = "Other";
      const name = p.name;
      
      if (name.includes("S26")) series = "S26";
      else if (name.includes("S25")) series = "S25";
      else if (name.includes("S24")) series = "S24";
      else if (name.includes("S23")) series = "S23";
      else if (name.includes("S22")) series = "S22";
      else if (name.includes("S21")) series = "S21";
      else if (name.includes("S20")) series = "S20";
      else if (name.includes("S10")) series = "S10";
      else if (name.includes("Z Fold")) series = "Z Fold";
      else if (name.includes("Note")) series = "Note";
      else if (name.includes("S8") || name.includes("S9")) series = "Legacy";

      if (!bySeries[series]) bySeries[series] = [];
      bySeries[series].push(p);
    }

    for (const [series, products] of Object.entries(bySeries)) {
      console.log(`\n--- ${series} (${products.length}) ---`);
      for (const p of products) {
        console.log(`  ID ${p.id}: ${p.name} - ₦${p.price.toLocaleString()} [${p.isArchived ? 'Archived' : 'Unpublished'}]`);
      }
    }

    console.log("\n=== CLEANUP COMPLETE ===");

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

cleanupCatalogue();
