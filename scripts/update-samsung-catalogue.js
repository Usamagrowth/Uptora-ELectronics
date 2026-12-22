/**
 * Samsung Catalogue Update Script
 * Updates existing Samsung products and creates missing variants
 * Total: 99 variants
 */

import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config({ path: ".env" });

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "uptora-electronics";

// All 99 requested variants with final selling prices
const requestedVariants = [
  // S26 Series (4)
  { name: "Samsung Galaxy S26 Ultra", storage: "256GB", condition: "UK Used", price: 1415000 },
  { name: "Samsung Galaxy S26 Ultra", storage: "512GB", condition: "UK Used", price: 1595000 },
  { name: "Samsung Galaxy S26 Ultra", storage: "256GB", condition: "Brand New", price: 1480000 },
  { name: "Samsung Galaxy S26 Ultra", storage: "512GB", condition: "Brand New", price: 1660000 },

  // S25 Series (8)
  { name: "Samsung Galaxy S25 Ultra", storage: "256GB", condition: "UK Used", price: 955000 },
  { name: "Samsung Galaxy S25 Ultra", storage: "512GB", condition: "UK Used", price: 1190000 },
  { name: "Samsung Galaxy S25 Plus", storage: "256GB", condition: "UK Used", price: 890000 },
  { name: "Samsung Galaxy S25", storage: "256GB", condition: "UK Used", price: 780000 },
  { name: "Samsung Galaxy S25 Ultra", storage: "256GB", condition: "Brand New", price: 1175000 },
  { name: "Samsung Galaxy S25 Ultra", storage: "512GB", condition: "Brand New", price: 1255000 },
  { name: "Samsung Galaxy S25 Plus", storage: "256GB", condition: "Brand New", price: 965000 },
  { name: "Samsung Galaxy S25", storage: "256GB", condition: "Brand New", price: 855000 },

  // S24 Series (9)
  { name: "Samsung Galaxy S24 Ultra", storage: "512GB", condition: "UK Used", price: 1000000 },
  { name: "Samsung Galaxy S24 Plus", storage: "256GB", condition: "UK Used", price: 650000 },
  { name: "Samsung Galaxy S24", storage: "128GB", condition: "UK Used", price: 580000 },
  { name: "Samsung Galaxy S24", storage: "256GB", condition: "UK Used", price: 625000 },
  { name: "Samsung Galaxy S24 Ultra", storage: "256GB", condition: "Brand New", price: 1025000 },
  { name: "Samsung Galaxy S24 Ultra", storage: "512GB", condition: "Brand New", price: 1065000 },
  { name: "Samsung Galaxy S24 Plus", storage: "256GB", condition: "Brand New", price: 715000 },
  { name: "Samsung Galaxy S24", storage: "128GB", condition: "Brand New", price: 655000 },
  { name: "Samsung Galaxy S24", storage: "256GB", condition: "Brand New", price: 705000 },

  // S23 Series (10)
  { name: "Samsung Galaxy S23 Ultra", storage: "256GB", condition: "UK Used", price: 650000 },
  { name: "Samsung Galaxy S23 Ultra", storage: "512GB", condition: "UK Used", price: 700000 },
  { name: "Samsung Galaxy S23 Plus", storage: "256GB", condition: "UK Used", price: 510000 },
  { name: "Samsung Galaxy S23", storage: "128GB", condition: "UK Used", price: 450000 },
  { name: "Samsung Galaxy S23", storage: "256GB", condition: "UK Used", price: 480000 },
  { name: "Samsung Galaxy S23 Ultra", storage: "256GB", condition: "Brand New", price: 710000 },
  { name: "Samsung Galaxy S23 Ultra", storage: "512GB", condition: "Brand New", price: 775000 },
  { name: "Samsung Galaxy S23 Plus", storage: "256GB", condition: "Brand New", price: 565000 },
  { name: "Samsung Galaxy S23", storage: "128GB", condition: "Brand New", price: 525000 },
  { name: "Samsung Galaxy S23", storage: "256GB", condition: "Brand New", price: 555000 },

  // S22 Series (12)
  { name: "Samsung Galaxy S22 Ultra", storage: "128GB", condition: "UK Used", price: 510000 },
  { name: "Samsung Galaxy S22 Ultra", storage: "256GB", condition: "UK Used", price: 550000 },
  { name: "Samsung Galaxy S22 Plus", storage: "128GB", condition: "UK Used", price: 360000 },
  { name: "Samsung Galaxy S22 Plus", storage: "256GB", condition: "UK Used", price: 375000 },
  { name: "Samsung Galaxy S22", storage: "128GB", condition: "UK Used", price: 320000 },
  { name: "Samsung Galaxy S22", storage: "256GB", condition: "UK Used", price: 350000 },
  { name: "Samsung Galaxy S22 Ultra", storage: "128GB", condition: "Brand New", price: 565000 },
  { name: "Samsung Galaxy S22 Ultra", storage: "256GB", condition: "Brand New", price: 625000 },
  { name: "Samsung Galaxy S22 Plus", storage: "128GB", condition: "Brand New", price: 435000 },
  { name: "Samsung Galaxy S22 Plus", storage: "256GB", condition: "Brand New", price: 450000 },
  { name: "Samsung Galaxy S22", storage: "128GB", condition: "Brand New", price: 405000 },
  { name: "Samsung Galaxy S22", storage: "256GB", condition: "Brand New", price: 425000 },

  // S21 Series (12)
  { name: "Samsung Galaxy S21 Ultra", storage: "128GB", condition: "UK Used", price: 355000 },
  { name: "Samsung Galaxy S21 Ultra", storage: "256GB", condition: "UK Used", price: 435000 },
  { name: "Samsung Galaxy S21 Plus", storage: "128GB", condition: "UK Used", price: 285000 },
  { name: "Samsung Galaxy S21 Plus", storage: "256GB", condition: "UK Used", price: 290000 },
  { name: "Samsung Galaxy S21", storage: "128GB", condition: "UK Used", price: 285000 },
  { name: "Samsung Galaxy S21", storage: "256GB", condition: "UK Used", price: 290000 },
  { name: "Samsung Galaxy S21 Ultra", storage: "128GB", condition: "Brand New", price: 435000 },
  { name: "Samsung Galaxy S21 Ultra", storage: "256GB", condition: "Brand New", price: 510000 },
  { name: "Samsung Galaxy S21 Plus", storage: "128GB", condition: "Brand New", price: 360000 },
  { name: "Samsung Galaxy S21 Plus", storage: "256GB", condition: "Brand New", price: 365000 },
  { name: "Samsung Galaxy S21", storage: "128GB", condition: "Brand New", price: 360000 },
  { name: "Samsung Galaxy S21", storage: "256GB", condition: "Brand New", price: 365000 },

  // S20 Series (8)
  { name: "Samsung Galaxy S20 Ultra", storage: "128GB", condition: "UK Used", price: 290000 },
  { name: "Samsung Galaxy S20 Ultra", storage: "256GB", condition: "UK Used", price: 310000 },
  { name: "Samsung Galaxy S20 Plus", storage: "128GB", condition: "UK Used", price: 255000 },
  { name: "Samsung Galaxy S20", storage: "128GB", condition: "UK Used", price: 250000 },
  { name: "Samsung Galaxy S20 Ultra", storage: "128GB", condition: "Brand New", price: 365000 },
  { name: "Samsung Galaxy S20 Ultra", storage: "256GB", condition: "Brand New", price: 385000 },
  { name: "Samsung Galaxy S20 Plus", storage: "128GB", condition: "Brand New", price: 320000 },
  { name: "Samsung Galaxy S20", storage: "128GB", condition: "Brand New", price: 315000 },

  // S10 Series (6)
  { name: "Samsung Galaxy S10 Plus", storage: "128GB", condition: "UK Used", price: 290000 },
  { name: "Samsung Galaxy S10", storage: "128GB", condition: "UK Used", price: 250000 },
  { name: "Samsung Galaxy S10e", storage: "128GB", condition: "UK Used", price: 220000 },
  { name: "Samsung Galaxy S10 Plus", storage: "128GB", condition: "Brand New", price: 365000 },
  { name: "Samsung Galaxy S10", storage: "128GB", condition: "Brand New", price: 315000 },
  { name: "Samsung Galaxy S10e", storage: "128GB", condition: "Brand New", price: 285000 },

  // Z Fold Series (20)
  { name: "Samsung Galaxy Z Fold7", storage: "256GB", condition: "UK Used", price: 1345000 },
  { name: "Samsung Galaxy Z Fold7", storage: "512GB", condition: "UK Used", price: 1395000 },
  { name: "Samsung Galaxy Z Fold6", storage: "256GB", condition: "UK Used", price: 980000 },
  { name: "Samsung Galaxy Z Fold6", storage: "512GB", condition: "UK Used", price: 1030000 },
  { name: "Samsung Galaxy Z Fold5", storage: "256GB", condition: "UK Used", price: 790000 },
  { name: "Samsung Galaxy Z Fold5", storage: "512GB", condition: "UK Used", price: 810000 },
  { name: "Samsung Galaxy Z Fold4", storage: "256GB", condition: "UK Used", price: 630000 },
  { name: "Samsung Galaxy Z Fold4", storage: "512GB", condition: "UK Used", price: 650000 },
  { name: "Samsung Galaxy Z Fold3", storage: "256GB", condition: "UK Used", price: 550000 },
  { name: "Samsung Galaxy Z Fold3", storage: "512GB", condition: "UK Used", price: 560000 },
  { name: "Samsung Galaxy Z Fold7", storage: "256GB", condition: "Brand New", price: 1410000 },
  { name: "Samsung Galaxy Z Fold7", storage: "512GB", condition: "Brand New", price: 1460000 },
  { name: "Samsung Galaxy Z Fold6", storage: "256GB", condition: "Brand New", price: 1055000 },
  { name: "Samsung Galaxy Z Fold6", storage: "512GB", condition: "Brand New", price: 1095000 },
  { name: "Samsung Galaxy Z Fold5", storage: "256GB", condition: "Brand New", price: 865000 },
  { name: "Samsung Galaxy Z Fold5", storage: "512GB", condition: "Brand New", price: 885000 },
  { name: "Samsung Galaxy Z Fold4", storage: "256GB", condition: "Brand New", price: 695000 },
  { name: "Samsung Galaxy Z Fold4", storage: "512GB", condition: "Brand New", price: 715000 },
  { name: "Samsung Galaxy Z Fold3", storage: "256GB", condition: "Brand New", price: 625000 },
  { name: "Samsung Galaxy Z Fold3", storage: "512GB", condition: "Brand New", price: 635000 },

  // Note Series (10)
  { name: "Samsung Galaxy Note20 Ultra", storage: "128GB", condition: "UK Used", price: 410000 },
  { name: "Samsung Galaxy Note20 Ultra", storage: "256GB", condition: "UK Used", price: 430000 },
  { name: "Samsung Galaxy Note20", storage: "256GB", condition: "UK Used", price: 260000 },
  { name: "Samsung Galaxy Note10 Plus", storage: "256GB", condition: "UK Used", price: 320000 },
  { name: "Samsung Galaxy Note10", storage: "256GB", condition: "UK Used", price: 260000 },
  { name: "Samsung Galaxy Note20 Ultra", storage: "128GB", condition: "Brand New", price: 475000 },
  { name: "Samsung Galaxy Note20 Ultra", storage: "256GB", condition: "Brand New", price: 495000 },
  { name: "Samsung Galaxy Note20", storage: "256GB", condition: "Brand New", price: 325000 },
  { name: "Samsung Galaxy Note10 Plus", storage: "256GB", condition: "Brand New", price: 405000 },
  { name: "Samsung Galaxy Note10", storage: "256GB", condition: "Brand New", price: 325000 },
];

// Mapping of existing product IDs to their new details
const existingProductUpdates = {
  71: { // S24 Ultra 256GB Brand New
    newName: "Samsung Galaxy S24 Ultra (256GB) - Brand New",
    newPrice: 1025000,
    oldPrice: 1050000
  },
  177: { // S23 Ultra 512GB Brand New - UPDATE TO UK USED 512GB
    newName: "Samsung Galaxy S23 Ultra (512GB) - UK Used",
    newPrice: 700000,
    oldPrice: 800000
  },
  178: { // S23 Ultra 256GB Brand New
    newName: "Samsung Galaxy S23 Ultra (256GB) - Brand New",
    newPrice: 710000,
    oldPrice: 765000
  },
  179: { // S23+ 256GB Brand New - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy S23 Plus (256GB) - UK Used",
    newPrice: 510000,
    oldPrice: 680000
  },
  182: { // S22 Ultra 256GB Brand New
    newName: "Samsung Galaxy S22 Ultra (256GB) - Brand New",
    newPrice: 625000,
    oldPrice: 603000
  },
  183: { // S22 Ultra 128GB Brand New - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S22 Ultra (128GB) - UK Used",
    newPrice: 510000,
    oldPrice: 570000
  },
  184: { // S22+ 128GB Brand New - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S22 Plus (128GB) - UK Used",
    newPrice: 360000,
    oldPrice: 420000
  },
  188: { // S22 Ultra 512GB Open Box - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy S22 Ultra (256GB) - UK Used",
    newPrice: 550000,
    oldPrice: 635000
  },
  189: { // S22 Ultra 128GB Open Box - KEEP AS UK USED 128GB
    newName: "Samsung Galaxy S22 Ultra (128GB) - UK Used",
    newPrice: 510000,
    oldPrice: 565000
  },
  190: { // S22+ 128GB Open Box - KEEP AS UK USED 128GB
    newName: "Samsung Galaxy S22 Plus (128GB) - UK Used",
    newPrice: 360000,
    oldPrice: 400000
  },
  191: { // S22 256GB Open Box - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy S22 (256GB) - UK Used",
    newPrice: 350000,
    oldPrice: 417000
  },
  185: { // S21 Ultra 512GB Brand New - UPDATE TO BRAND NEW 256GB
    newName: "Samsung Galaxy S21 Ultra (256GB) - Brand New",
    newPrice: 510000,
    oldPrice: 540000
  },
  186: { // S21 Ultra 256GB Brand New
    newName: "Samsung Galaxy S21 Ultra (256GB) - Brand New",
    newPrice: 510000,
    oldPrice: 495000
  },
  187: { // S21 Ultra 128GB Brand New - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S21 Ultra (128GB) - UK Used",
    newPrice: 355000,
    oldPrice: 445000
  },
  192: { // S21+ 256GB Open Box - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy S21 Plus (256GB) - UK Used",
    newPrice: 290000,
    oldPrice: 380000
  },
  193: { // S21+ 128GB Open Box - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S21 Plus (128GB) - UK Used",
    newPrice: 285000,
    oldPrice: 345000
  },
  194: { // S21 256GB Open Box - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy S21 (256GB) - UK Used",
    newPrice: 290000,
    oldPrice: 355000
  },
  195: { // S21 128GB Open Box - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S21 (128GB) - UK Used",
    newPrice: 285000,
    oldPrice: 300000
  },
  196: { // S20+ 128GB Open Box - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S20 Plus (128GB) - UK Used",
    newPrice: 255000,
    oldPrice: 295000
  },
  197: { // S10+ 128GB Open Box - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S10 Plus (128GB) - UK Used",
    newPrice: 290000,
    oldPrice: 305000
  },
  198: { // S10 128GB Open Box - UPDATE TO UK USED 128GB
    newName: "Samsung Galaxy S10 (128GB) - UK Used",
    newPrice: 250000,
    oldPrice: 270000
  },
  70: { // Z Fold 5 512GB Brand New - UPDATE TO UK USED 512GB
    newName: "Samsung Galaxy Z Fold5 (512GB) - UK Used",
    newPrice: 810000,
    oldPrice: 950000
  },
  202: { // Note20 Ultra 256GB Open Box - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy Note20 Ultra (256GB) - UK Used",
    newPrice: 430000,
    oldPrice: 450000
  },
  204: { // Note10+ 256GB Open Box - UPDATE TO UK USED 256GB
    newName: "Samsung Galaxy Note10 Plus (256GB) - UK Used",
    newPrice: 320000,
    oldPrice: 300000
  },
};

// Product descriptions for each model
const productDescriptions = {
  "Samsung Galaxy S26 Ultra": "Experience the future of smartphones with the Samsung Galaxy S26 Ultra. This flagship device features cutting-edge AI capabilities, advanced camera technology, and premium build quality. The S26 Ultra delivers exceptional performance for power users and professionals.",
  "Samsung Galaxy S25 Ultra": "The Samsung Galaxy S25 Ultra represents the pinnacle of smartphone innovation. With its advanced camera system, powerful processor, and stunning display, it offers an uncompromising mobile experience for photography enthusiasts and productivity-focused users.",
  "Samsung Galaxy S25 Plus": "Samsung Galaxy S25 Plus balances performance and value with its large display, capable camera system, and long-lasting battery. Perfect for users who want premium features without the Ultra price tag.",
  "Samsung Galaxy S25": "The Samsung Galaxy S25 brings flagship features to a more compact form factor. With its powerful performance, versatile camera, and sleek design, it's ideal for users who prefer a smaller device without compromising on quality.",
  "Samsung Galaxy S24 Ultra": "Samsung Galaxy S24 Ultra introduces Galaxy AI, transforming how you interact with your smartphone. The advanced camera system, S Pen integration, and intelligent features make it a productivity powerhouse.",
  "Samsung Galaxy S24 Plus": "Samsung Galaxy S24 Plus offers a generous display and capable performance in a refined design. The balanced feature set makes it suitable for everyday use, gaming, and content consumption.",
  "Samsung Galaxy S24": "Samsung Galaxy S24 delivers flagship performance in a compact design. With AI-powered features, excellent cameras, and all-day battery life, it's perfect for users who want premium quality in a smaller device.",
  "Samsung Galaxy S23 Ultra": "Samsung Galaxy S23 Ultra features the groundbreaking 200MP camera system, S Pen, and powerful performance. The pro-grade camera and productivity features make it ideal for creative professionals and power users.",
  "Samsung Galaxy S23 Plus": "Samsung Galaxy S23 Plus offers a large display and versatile camera system in a premium design. The balanced performance and battery life make it suitable for all-day use.",
  "Samsung Galaxy S23": "Samsung Galaxy S23 brings flagship performance to a compact form factor. With its advanced camera, powerful processor, and refined design, it's perfect for users who prefer smaller devices.",
  "Samsung Galaxy S22 Ultra": "Samsung Galaxy S22 Ultra combines the S Pen with a pro-grade camera system. The Nightography capabilities and versatile zoom make it excellent for photography enthusiasts.",
  "Samsung Galaxy S22 Plus": "Samsung Galaxy S22 Plus features a large display and capable cameras in a sleek design. The balanced performance and battery life suit everyday needs.",
  "Samsung Galaxy S22": "Samsung Galaxy S22 offers flagship features in a compact design. With advanced cameras and powerful performance, it's ideal for users who prefer smaller devices.",
  "Samsung Galaxy S21 Ultra": "Samsung Galaxy S21 Ultra introduced the S Pen to the S series. With its versatile camera system and premium build, it remains a capable flagship device.",
  "Samsung Galaxy S21 Plus": "Samsung Galaxy S21 Plus provides a large display and solid performance. The balanced feature set makes it suitable for everyday use and entertainment.",
  "Samsung Galaxy S21": "Samsung Galaxy S21 delivers capable performance in a compact design. With its reliable cameras and long battery life, it's a practical choice for daily use.",
  "Samsung Galaxy S20 Ultra": "Samsung Galaxy S20 Ultra pushed boundaries with its 100x Space Zoom and large display. The advanced camera system makes it suitable for photography enthusiasts.",
  "Samsung Galaxy S20 Plus": "Samsung Galaxy S20 Plus offers a large display and capable cameras. The balanced performance suits everyday use and content consumption.",
  "Samsung Galaxy S20": "Samsung Galaxy S20 brings 5G connectivity and capable performance. The compact design and reliable features make it a practical everyday device.",
  "Samsung Galaxy S10 Plus": "Samsung Galaxy S10 Plus offers a large display and versatile cameras. The premium design and features remain relevant for everyday use.",
  "Samsung Galaxy S10": "Samsung Galaxy S10 delivers flagship performance in a compact design. The reliable performance and cameras suit daily needs.",
  "Samsung Galaxy S10e": "Samsung Galaxy S10e provides flagship features in an affordable package. The compact design and capable performance make it an excellent value option.",
  "Samsung Galaxy Z Fold7": "Samsung Galaxy Z Fold7 represents the ultimate foldable experience. With its innovative hinge, large main display, and multitasking capabilities, it transforms how you work and play.",
  "Samsung Galaxy Z Fold6": "Samsung Galaxy Z Fold6 refines the foldable form factor with improved durability and performance. The multitasking features and large displays make it a productivity powerhouse.",
  "Samsung Galaxy Z Fold5": "Samsung Galaxy Z Fold5 offers a refined foldable experience with improved hinge and water resistance. The dual displays and multitasking suit productivity-focused users.",
  "Samsung Galaxy Z Fold4": "Samsung Galaxy Z Fold4 delivers a versatile foldable experience. The taskbar, multi-window features, and capable cameras make it suitable for work and entertainment.",
  "Samsung Galaxy Z Fold3": "Samsung Galaxy Z Fold3 brought foldable technology to the mainstream. With S Pen support and water resistance, it remains a capable foldable device.",
  "Samsung Galaxy Note20 Ultra": "Samsung Galaxy Note20 Ultra combines the S Pen with pro-grade cameras. The productivity features and large display make it ideal for power users.",
  "Samsung Galaxy Note20": "Samsung Galaxy Note20 delivers S Pen productivity in a refined design. The balanced performance and battery life suit everyday use.",
  "Samsung Galaxy Note10 Plus": "Samsung Galaxy Note10 Plus offers a large display and S Pen functionality. The premium design and features remain capable for daily use.",
  "Samsung Galaxy Note10": "Samsung Galaxy Note10 brings S Pen productivity to a compact form factor. The reliable performance suits everyday productivity needs.",
};

function generateSlug(name) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function generateProductName(variant) {
  return `${variant.name} (${variant.storage}GB) - ${variant.condition}`;
}

function getTags(variant) {
  const model = variant.name.replace("Samsung Galaxy ", "");
  const tags = ["Samsung", model, variant.storage + "GB", "Smartphones"];
  if (variant.condition === "UK Used") {
    tags.push("UK Used");
  } else {
    tags.push("Brand New");
  }
  return tags;
}

async function updateCatalogue() {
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

    // Get highest product ID
    const highestId = await productsCollection
      .find({}, { id: 1 })
      .sort({ id: -1 })
      .limit(1)
      .toArray();
    let nextId = highestId.length > 0 ? highestId[0].id + 1 : 1;
    console.log(`Starting product ID: ${nextId}`);

    // Phase 1: Update existing products
    console.log("\n=== PHASE 1: UPDATING EXISTING PRODUCTS ===");
    let updatedCount = 0;

    for (const [id, update] of Object.entries(existingProductUpdates)) {
      const existing = await productsCollection.findOne({ id: Number(id) });
      if (!existing) {
        console.log(`⚠️  Product ID ${id} not found, skipping`);
        continue;
      }

      const newSlug = generateSlug(update.newName);
      
      // Check if slug already exists
      const slugExists = await productsCollection.findOne({ slug: newSlug, id: { $ne: Number(id) } });
      if (slugExists) {
        console.log(`⚠️  Slug conflict for ${update.newName}, adding suffix`);
        let suffix = 2;
        while (await productsCollection.findOne({ slug: `${newSlug}-${suffix}`, id: { $ne: Number(id) } })) {
          suffix++;
        }
        update.slugSuffix = `-${suffix}`;
      }

      // Find matching variant for description
      const variant = requestedVariants.find(v => 
        v.name === update.newName.split(" (")[0] && 
        v.condition === update.newName.split(" - ")[1]
      );

      const description = variant ? productDescriptions[variant.name] : `Premium Samsung smartphone with updated specifications.`;
      const storage = variant ? variant.storage : "256GB";
      const condition = variant ? variant.condition : "Brand New";
      const modelName = variant ? variant.name : update.newName.split(" (")[0];

      const result = await productsCollection.updateOne(
        { id: Number(id) },
        {
          $set: {
            name: update.newName,
            slug: newSlug + (update.slugSuffix || ""),
            price: update.newPrice,
            description: description,
            specifications: {
              Brand: "Samsung",
              Model: modelName,
              Storage: storage + "GB",
              Condition: condition,
              Category: "Smartphones"
            },
            tags: ["Samsung", modelName, storage + "GB", "Smartphones", condition],
            updatedAt: new Date()
          }
        }
      );

      if (result.modifiedCount > 0) {
        console.log(`✓ Updated ID ${id}: ${existing.name} → ${update.newName} (₦${update.oldPrice.toLocaleString()} → ₦${update.newPrice.toLocaleString()})`);
        updatedCount++;
      }
    }

    console.log(`\nUpdated ${updatedCount} existing products`);

    // Phase 2: Create missing variants
    console.log("\n=== PHASE 2: CREATING MISSING VARIANTS ===");
    let createdCount = 0;
    let skippedCount = 0;

    for (const variant of requestedVariants) {
      const productName = generateProductName(variant);
      const slug = generateSlug(productName);

      // Check if this variant already exists
      const existing = await productsCollection.findOne({
        name: productName,
        brand: "Samsung"
      });

      if (existing) {
        console.log(`- Skipped (already exists): ${productName}`);
        skippedCount++;
        continue;
      }

      // Check slug uniqueness
      let finalSlug = slug;
      let suffix = 2;
      while (await productsCollection.findOne({ slug: finalSlug })) {
        finalSlug = `${slug}-${suffix}`;
        suffix++;
      }

      const newProduct = {
        id: nextId++,
        slug: finalSlug,
        name: productName,
        brand: "Samsung",
        category: "Phones & Tablets",
        subcategory: "Smartphones",
        price: variant.price,
        discountPrice: null,
        image: `/products/${slug.replace(/-/g, '')}.jpg`, // Placeholder, will need real images
        images: [`/products/${slug.replace(/-/g, '')}.jpg`],
        description: productDescriptions[variant.name] || `Premium ${variant.name} smartphone with ${variant.storage}GB storage. ${variant.condition} condition.`,
        specifications: {
          Brand: "Samsung",
          Model: variant.name,
          Storage: variant.storage + "GB",
          Condition: variant.condition,
          Category: "Smartphones"
        },
        stock: 100,
        inStock: true,
        options: [],
        rating: 0,
        featured: false,
        bestSeller: false,
        newArrival: false,
        sale: false,
        tags: getTags(variant),
        warranty: null,
        deliveryInformation: null,
        purchasingMethod: "price_confirmation",
        isPublished: false, // Unpublished for admin review
        isArchived: false,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const result = await productsCollection.insertOne(newProduct);
      console.log(`✓ Created ID ${newProduct.id}: ${productName} - ₦${variant.price.toLocaleString()}`);
      createdCount++;
    }

    console.log(`\nCreated ${createdCount} new variants`);
    console.log(`Skipped ${skippedCount} already-existing variants`);

    // Final summary
    console.log("\n=== FINAL SUMMARY ===");
    console.log(`Existing products updated: ${updatedCount}`);
    console.log(`New variants created: ${createdCount}`);
    console.log(`Already existing (skipped): ${skippedCount}`);
    console.log(`Total Samsung variants: ${updatedCount + createdCount + skippedCount}`);
    console.log(`Next available product ID: ${nextId}`);

    // Verify total
    const totalSamsung = await productsCollection.countDocuments({ brand: "Samsung" });
    console.log(`Total Samsung products in database: ${totalSamsung}`);

  } catch (error) {
    console.error("Error:", error);
  } finally {
    await client.close();
  }
}

updateCatalogue();
