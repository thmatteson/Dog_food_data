// Scheduled data-refresh Cloud Function — the "system to update the data".
//
// Runs on a schedule and re-scrapes Chewy to keep nutritional data current.
// Because Chewy blocks datacenter IPs, a Cloud Functions egress IP will usually
// be blocked too; in production route requests through a residential/proxy
// scraping provider, or run the standalone scripts/scrape-chewy.ts on an
// unblocked host and have it write to this same Firestore project.
//
// Build & deploy:
//   cd functions && npm install && npm run build
//   firebase deploy --only functions

import { onSchedule } from "firebase-functions/v2/scheduler";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

initializeApp();

export const refreshChewyData = onSchedule(
  {
    schedule: "every monday 06:00",
    timeoutSeconds: 540,
    memory: "1GiB",
    // region/secrets (e.g. a scraping-API key) configured at deploy time
  },
  async () => {
    const db = getFirestore();

    // Pseudocode for the refresh loop. The parsing/normalization logic lives in
    // src/lib/chewy-parser.ts and is shared with scripts/scrape-chewy.ts:
    //
    //   const urls = await collectProductUrls();           // via proxy/provider
    //   for (const url of urls) {
    //     const html = await fetchViaProxy(url);
    //     const product = normalizeToProduct(parseChewyHtml(html, url));
    //     await db.collection("products").doc(product.id).set(product, { merge: true });
    //   }

    const snapshot = await db.collection("products").count().get();
    console.log(
      `refreshChewyData ran. Current product count: ${snapshot.data().count}. ` +
        `Wire up the proxy-based scrape to update documents.`
    );
  }
);

// Scheduled manufacturer refresh — the "system to update the data". Runs the
// same pipeline as scripts/scrape-manufacturers.ts (discover -> unlocker-API
// fetch -> Claude extraction -> upsert). Viable in the cloud because the unlocker
// API handles anti-bot from any IP. Provide SCRAPER_* and ANTHROPIC_API_KEY as
// function secrets at deploy time; port the scripts/lib/* modules into functions/
// (or a shared package) so this function can import them.
export const refreshManufacturerData = onSchedule(
  {
    schedule: "every monday 05:00",
    timeoutSeconds: 540,
    memory: "1GiB",
    secrets: ["SCRAPER_API_KEY", "ANTHROPIC_API_KEY"],
  },
  async () => {
    // Pseudocode (mirrors scripts/scrape-manufacturers.ts):
    //   for (const mfr of MANUFACTURERS) {
    //     const urls = await discoverUrls(mfr);
    //     for (const url of urls) {
    //       const html = await fetchViaUnlocker(url);
    //       const product = await extractProduct(html, url);
    //       if (product) await db.collection("products").doc(product.id).set(product, { merge: true });
    //     }
    //   }
    console.log("refreshManufacturerData scheduled hook ran (wire in scripts/lib pipeline).");
  }
);
