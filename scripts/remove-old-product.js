/**
 * Remove remaining old-format Samsung products
 */

import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "uptora-electronics";

async function removeOldProducts() {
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

    // Remove old-format products
    const oldProducts = [203, 203]; // Note 20 (old format)
    
    for (const id of oldProducts) {
      const result = await productsCollection.deleteOne({ id: id });
      console.log(`Removed old product ID ${id}: ${result.deletedCount > 0 ? 'Success' : 'Not found'}`);
    }

    // Verify final count
    const finalSamsung = await productsCollection.countDocuments({ brand: "Samsung" });
    console.log(`Final Samsung product count: ${finalSamsung}`);

    if (finalSamsung === 102) {
      console.log("✓ Correct count: 99 variants + 3 legacy = 102");
    } else {
      console.log(`⚠️  Expected 102, got ${finalSamsung}`);
    }

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

removeOldProducts();
