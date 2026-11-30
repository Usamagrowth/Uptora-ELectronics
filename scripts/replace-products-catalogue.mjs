import nextEnv from "@next/env";
import { MongoClient } from "mongodb";
import { readFile, access } from "node:fs/promises";
import path from "node:path";

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const APPLY = process.argv.includes("--apply");
const CONFIRM = process.argv.find((arg) => arg.startsWith("--confirm="))?.split("=")[1];
const ALLOW_ORDER_REFERENCES = process.argv.includes("--allow-order-references");

const uri = process.env.MONGODB_URI;
const dbName =
  process.env.MONGODB_DB_NAME ||
  process.env.MONGODB_DB ||
  "uptora-electronics";

const cataloguePath = path.join(
  process.cwd(),
  "data",
  "products-replacement.json"
);

function assertUnique(values, label) {
  const seen = new Set();
  const duplicates = [];
  for (const value of values) {
    if (seen.has(value)) duplicates.push(value);
    seen.add(value);
  }
  if (duplicates.length) {
    throw new Error(`Duplicate ${label}: ${[...new Set(duplicates)].join(", ")}`);
  }
}

async function main() {
  if (!uri) {
    throw new Error(
      "MONGODB_URI is missing. Check your project's .env.local file. Do not paste the URI into chat."
    );
  }

  const sourceProducts = JSON.parse(await readFile(cataloguePath, "utf8"));

  if (!Array.isArray(sourceProducts) || sourceProducts.length === 0) {
    throw new Error("The replacement catalogue is empty or invalid.");
  }

  assertUnique(sourceProducts.map((p) => p.id), "product IDs");
  assertUnique(sourceProducts.map((p) => p.slug), "product slugs");

  const importedAt = new Date();
  const products = sourceProducts.map((p) => ({
    ...p,
    specifications: p.specifications || {},
    createdAt: p.createdAt ? new Date(p.createdAt) : importedAt,
    updatedAt: p.updatedAt ? new Date(p.updatedAt) : importedAt,
  }));

  for (const [index, p] of products.entries()) {
    for (const field of ["id", "slug", "name", "category", "price", "image", "description"]) {
      if (p[field] === undefined || p[field] === null || p[field] === "") {
        throw new Error(`Product at index ${index} is missing required field: ${field}`);
      }
    }

    if (!Number.isFinite(Number(p.price)) || Number(p.price) < 0) {
      throw new Error(`Invalid price for product ${p.name}`);
    }

    if (!p.image.startsWith("/products/")) {
      throw new Error(`Image path must start with /products/: ${p.name}`);
    }

    for (const imagePath of p.images || [p.image]) {
      const localPath = path.join(
        process.cwd(),
        "public",
        imagePath.replace(/^\/+/, "")
      );
      try {
        await access(localPath);
      } catch {
        throw new Error(`Image file is missing: ${localPath}`);
      }
    }
  }

  console.log(`Catalogue validation passed: ${products.length} products.`);
  console.log(`Published: ${products.filter((p) => p.isPublished).length}`);
  console.log(`Unpublished for review: ${products.filter((p) => !p.isPublished).length}`);

  const client = new MongoClient(uri);

  try {
    await client.connect();
    const db = client.db(dbName);
    const live = db.collection("products");
    const existing = await live.find({}).toArray();

    console.log(`Database: ${dbName}`);
    console.log(`Current live product count: ${existing.length}`);

    const hasOrdersCollection = await db
      .listCollections({ name: "orders" }, { nameOnly: true })
      .hasNext();

    if (hasOrdersCollection) {
      const orderCount = await db.collection("orders").countDocuments({});
      console.log(`Orders collection documents: ${orderCount}`);

      if (orderCount > 0 && !ALLOW_ORDER_REFERENCES) {
        throw new Error(
          "Orders exist. Before replacing products, inspect your order schema to confirm order items store product snapshots and do not rely on looking up deleted products by numeric product ID. Re-run only after that check with --allow-order-references."
        );
      }
    }

    if (!APPLY) {
      console.log("");
      console.log("DRY RUN ONLY — no database records were changed.");
      console.log(
        "After checking the output and confirming order-history compatibility, run:"
      );
      console.log(
        "node scripts/replace-products-catalogue.mjs --apply --confirm=REPLACE-PRODUCTS --allow-order-references"
      );
      return;
    }

    if (CONFIRM !== "REPLACE-PRODUCTS") {
      throw new Error(
        "Destructive replacement blocked. Add --confirm=REPLACE-PRODUCTS to explicitly approve it."
      );
    }

    const stamp = new Date().toISOString().replace(/[-:.TZ]/g, "");
    const backupName = `products_backup_${stamp}`;
    const stagingName = `products_staging_${stamp}`;

    if (existing.length) {
      await db.collection(backupName).insertMany(existing);
      console.log(`Backup created: ${backupName} (${existing.length} records)`);
    }

    const staging = db.collection(stagingName);
    await staging.insertMany(products);
    const stagedCount = await staging.countDocuments({});

    if (stagedCount !== products.length) {
      throw new Error(
        `Staging count mismatch: expected ${products.length}, got ${stagedCount}`
      );
    }

    try {
      await live.deleteMany({});
      await live.insertMany(products);
      const finalCount = await live.countDocuments({});

      if (finalCount !== products.length) {
        throw new Error(
          `Live count mismatch: expected ${products.length}, got ${finalCount}`
        );
      }

      await staging.drop();
      console.log("");
      console.log(`Replacement successful. Live products: ${finalCount}`);
      if (existing.length) {
        console.log(`Previous catalogue preserved in: ${backupName}`);
      }
      console.log("The orders collection was not modified.");
    } catch (error) {
      console.error("Replacement failed. Attempting to restore the previous catalogue...");

      await live.deleteMany({});
      if (existing.length) {
        await live.insertMany(existing);
      }

      console.error("Previous live products restored from the in-memory backup.");
      console.error(`Persistent backup collection, if created: ${backupName}`);
      throw error;
    }
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("\nCATALOGUE IMPORT FAILED:");
  console.error(error.message || error);
  process.exitCode = 1;
});
