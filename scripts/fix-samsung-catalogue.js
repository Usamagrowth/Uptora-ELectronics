/**
 * Fix Samsung Catalogue - Remove "GBGB" duplicates and fix storage field
 */

import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "uptora-electronics";

async function fixCatalogue() {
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

    // Phase 1: Fix storage field in specifications
    console.log("\n=== PHASE 1: FIXING STORAGE FIELD ===");
    
    const productsWithBadStorage = await productsCollection.find({
      "specifications.Storage": { $regex: /GBGB/ }
    }).toArray();

    console.log(`Found ${productsWithBadStorage.length} products with "GBGB" in storage`);

    for (const product of productsWithBadStorage) {
      const oldStorage = product.specifications.Storage;
      const newStorage = oldStorage.replace("GBGB", "GB");
      
      await productsCollection.updateOne(
        { _id: product._id },
        {
          $set: {
            "specifications.Storage": newStorage,
            name: product.name.replace("GBGB", "GB"),
            updatedAt: new Date()
          }
        }
      );
      
      console.log(`✓ Fixed ${product.name}: ${oldStorage} → ${newStorage}`);
    }

    // Phase 2: Remove duplicate variants (keep only one per model/storage/condition)
    console.log("\n=== PHASE 2: REMOVING DUPLICATES ===");

    // Get all Samsung products sorted by ID
    const allSamsung = await productsCollection
      .find({ brand: "Samsung" })
      .sort({ id: 1 })
      .toArray();

    console.log(`Total Samsung products: ${allSamsung.length}`);

    // Group by model, storage, and condition
    const grouped = {};
    for (const product of allSamsung) {
      // Extract model name, storage, and condition from name
      const match = product.name.match(/(.+?) \((\d+GB)GB\) - (.+)/);
      if (match) {
        const key = `${match[1]}|${match[2]}|${match[3]}`;
        if (!grouped[key]) {
          grouped[key] = [];
        }
        grouped[key].push(product);
      }
    }

    // Find and remove duplicates (keep lowest ID)
    let duplicatesRemoved = 0;
    for (const [key, products] of Object.entries(grouped)) {
      if (products.length > 1) {
        // Sort by ID, keep the first one
        products.sort((a, b) => a.id - b.id);
        const toKeep = products[0];
        const toRemove = products.slice(1);

        for (const remove of toRemove) {
          await productsCollection.deleteOne({ _id: remove._id });
          console.log(`✓ Removed duplicate ID ${remove.id}: ${remove.name}`);
          duplicatesRemoved++;
        }
      }
    }

    console.log(`\nRemoved ${duplicatesRemoved} duplicate products`);

    // Phase 3: Verify final count
    const finalSamsung = await productsCollection.countDocuments({ brand: "Samsung" });
    console.log(`\nFinal Samsung product count: ${finalSamsung}`);

    // Phase 4: Fix legacy products (S8, S9, S9+) - keep them archived
    console.log("\n=== PHASE 4: VERIFYING LEGACY PRODUCTS ===");
    const legacyProducts = await productsCollection.find({
      brand: "Samsung",
      name: { $regex: /(S8|S9)/ }
    }).toArray();

    console.log(`Legacy products (S8, S9): ${legacyProducts.length}`);
    for (const p of legacyProducts) {
      console.log(`  - ID ${p.id}: ${p.name} (Archived: ${p.isArchived})`);
    }

    console.log("\n=== CLEANUP COMPLETE ===");

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

fixCatalogue();
