// Firebase Admin init for Node scripts (seed / scrape). Separate from
// src/lib/firebaseAdmin.ts, which carries a `server-only` guard that would throw
// outside the Next.js server runtime.
//
// Credentials, in order of precedence:
//   FIREBASE_SERVICE_ACCOUNT       inline service-account JSON
//   GOOGLE_APPLICATION_CREDENTIALS path to a service-account key file
//   FIRESTORE_EMULATOR_HOST        local emulator (no real credentials needed)

import { config as loadEnv } from "dotenv";
import { getApps, initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import type { Product } from "../../src/lib/types";

loadEnv({ path: ".env.local" });
loadEnv(); // also read .env if present

const COLLECTION = "products";

function projectId(): string {
  return (
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "dog-food-data-local"
  );
}

export function getDb() {
  if (!getApps().length) {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
      const svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      initializeApp({ credential: cert(svc), projectId: svc.project_id });
    } else if (process.env.FIRESTORE_EMULATOR_HOST) {
      initializeApp({ projectId: projectId() });
    } else {
      initializeApp({ credential: applicationDefault(), projectId: projectId() });
    }
  }
  return getFirestore();
}

/** Idempotent upsert keyed by product id (merge so re-runs don't duplicate). */
export async function upsertProducts(products: Product[]): Promise<void> {
  const db = getDb();
  const batch = db.batch();
  for (const p of products) {
    batch.set(db.collection(COLLECTION).doc(p.id), p, { merge: true });
  }
  await batch.commit();
}

export { COLLECTION };
