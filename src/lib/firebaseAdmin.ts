// Firebase Admin SDK — used by server components, seed/scrape scripts, and Cloud
// Functions. Initialized lazily and only when Firebase is actually configured, so
// the app can also run in a local "seed fallback" mode with no credentials.

import "server-only";
import {
  getApps,
  initializeApp,
  cert,
  applicationDefault,
  type App,
} from "firebase-admin/app";
import { getFirestore, type Firestore } from "firebase-admin/firestore";

let cached: Firestore | null = null;
let attempted = false;

/** True when enough config is present to talk to Firestore (live or emulator). */
export function isFirestoreConfigured(): boolean {
  return Boolean(
    process.env.FIRESTORE_EMULATOR_HOST ||
      process.env.GOOGLE_APPLICATION_CREDENTIALS ||
      process.env.FIREBASE_SERVICE_ACCOUNT ||
      process.env.FIREBASE_PROJECT_ID
  );
}

function initAdminApp(): App {
  if (getApps().length) return getApps()[0];

  const projectId =
    process.env.FIREBASE_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ||
    "dog-food-data-local";

  // Inline service-account JSON (e.g. from a secret) takes precedence.
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
    return initializeApp({ credential: cert(svc), projectId: svc.project_id });
  }

  // When pointed at the emulator, no real credentials are required.
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    return initializeApp({ projectId });
  }

  return initializeApp({ credential: applicationDefault(), projectId });
}

/** Returns a Firestore instance, or null when Firebase isn't configured. */
export function getAdminDb(): Firestore | null {
  if (cached) return cached;
  if (attempted) return null;
  attempted = true;
  if (!isFirestoreConfigured()) return null;
  try {
    cached = getFirestore(initAdminApp());
    return cached;
  } catch (err) {
    console.warn("[firebaseAdmin] init failed, using seed fallback:", err);
    return null;
  }
}
