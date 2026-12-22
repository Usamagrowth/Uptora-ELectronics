/**
 * Script to inspect existing Samsung and iPhone products in MongoDB
 * This will help create a matching report before making any changes
 */

import { MongoClient } from "mongodb";
import dotenv from "dotenv";

// Load environment variables
dotenv.config({ path: ".env" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "uptora-electronics";

async function inspectProducts() {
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

    // Get all Samsung products (including archived and unpublished)
    const samsungProducts = await productsCollection
      .find({ brand: "Samsung" })
      .sort({ name: 1 })
      .toArray();

    console.log(`\n=== SAMSUNG PRODUCTS (${samsungProducts.length} total) ===\n`);

    // Group by model series
    const samsungBySeries = {};
    samsungProducts.forEach((p) => {
      const name = p.name;
      let series = "Other";

      if (name.includes("S26")) series = "S26 Series";
      else if (name.includes("S25")) series = "S25 Series";
      else if (name.includes("S24")) series = "S24 Series";
      else if (name.includes("S23")) series = "S23 Series";
      else if (name.includes("S22")) series = "S22 Series";
      else if (name.includes("S21")) series = "S21 Series";
      else if (name.includes("S20")) series = "S20 Series";
      else if (name.includes("S10")) series = "S10 Series";
      else if (name.includes("Z Fold")) series = "Z Fold Series";
      else if (name.includes("Note")) series = "Note Series";

      if (!samsungBySeries[series]) samsungBySeries[series] = [];
      samsungBySeries[series].push(p);
    });

    // Print Samsung products by series
    for (const [series, products] of Object.entries(samsungBySeries)) {
      console.log(`\n--- ${series} (${products.length}) ---`);
      products.forEach((p) => {
        console.log(`  ID: ${p.id}`);
        console.log(`  Name: ${p.name}`);
        console.log(`  Price: ₦${p.price.toLocaleString()}`);
        console.log(`  Stock: ${p.stock}`);
        console.log(`  Published: ${p.isPublished}`);
        console.log(`  Archived: ${p.isArchived}`);
        console.log(`  Image: ${p.image}`);
        console.log(`  Slug: ${p.slug}`);
        console.log(`  Description: ${p.description.substring(0, 100)}...`);
        console.log(`  _id: ${p._id}`);
        console.log("");
      });
    }

    // Get all iPhone products for structure reference
    const iphoneProducts = await productsCollection
      .find({ brand: "Apple", category: "Phones & Tablets" })
      .sort({ name: 1 })
      .limit(10)
      .toArray();

    console.log(`\n=== IPHONE PRODUCTS (Sample for structure reference - ${iphoneProducts.length} shown) ===\n`);

    iphoneProducts.forEach((p) => {
      console.log(`\n--- Sample iPhone Product ---`);
      console.log(`ID: ${p.id}`);
      console.log(`Name: ${p.name}`);
      console.log(`Brand: ${p.brand}`);
      console.log(`Category: ${p.category}`);
      console.log(`Subcategory: ${p.subcategory}`);
      console.log(`Price: ₦${p.price.toLocaleString()}`);
      console.log(`Stock: ${p.stock}`);
      console.log(`In Stock: ${p.inStock}`);
      console.log(`Published: ${p.isPublished}`);
      console.log(`Archived: ${p.isArchived}`);
      console.log(`Image: ${p.image}`);
      console.log(`Images: ${p.images?.length || 0}`);
      console.log(`Slug: ${p.slug}`);
      console.log(`Description length: ${p.description?.length || 0}`);
      console.log(`Specifications: ${JSON.stringify(p.specifications)}`);
      console.log(`Tags: ${p.tags?.join(", ") || "none"}`);
      console.log(`Warranty: ${p.warranty || "none"}`);
      console.log(`Delivery: ${p.deliveryInformation || "none"}`);
      console.log(`Purchasing Method: ${p.purchasingMethod}`);
      console.log(`Featured: ${p.featured}`);
      console.log(`Best Seller: ${p.bestSeller}`);
      console.log(`New Arrival: ${p.newArrival}`);
      console.log(`Sale: ${p.sale}`);
      console.log(`Rating: ${p.rating}`);
      console.log(`Options: ${p.options?.length || 0}`);
      console.log(`Created: ${p.createdAt}`);
      console.log(`Updated: ${p.updatedAt}`);
      console.log(`_id: ${p._id}`);
    });

    // Get total counts
    const totalProducts = await productsCollection.countDocuments();
    const samsungCount = await productsCollection.countDocuments({ brand: "Samsung" });
    const appleCount = await productsCollection.countDocuments({ brand: "Apple" });

    console.log(`\n=== COLLECTION STATISTICS ===`);
    console.log(`Total products: ${totalProducts}`);
    console.log(`Samsung products: ${samsungCount}`);
    console.log(`Apple products: ${appleCount}`);

    // Get highest product ID
    const highestId = await productsCollection
      .find({}, { id: 1 })
      .sort({ id: -1 })
      .limit(1)
      .toArray();
    console.log(`Highest product ID: ${highestId[0]?.id || 0}`);

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

inspectProducts();
