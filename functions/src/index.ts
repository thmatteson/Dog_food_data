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
