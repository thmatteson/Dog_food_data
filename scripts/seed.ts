// Seeds Firestore with the curated real dataset in data/seed-products.ts.
// Idempotent: re-running upserts the same documents by id.
//
// Usage (against the emulator):
//   FIRESTORE_EMULATOR_HOST=localhost:8080 npx tsx scripts/seed.ts
// Usage (against a live project): provide FIREBASE_SERVICE_ACCOUNT or
//   GOOGLE_APPLICATION_CREDENTIALS, then: npx tsx scripts/seed.ts

import { seedProducts } from "../data/seed-products";
import { upsertProducts } from "./lib/firestore-admin";

async function main() {
  console.log(`Seeding ${seedProducts.length} products…`);
  await upsertProducts(seedProducts);
  console.log("Done. Firestore `products` collection populated.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
