// Chewy dog-food scraper. Drives a real browser (Playwright) to collect product
// URLs from the dog-food category, parses each product page with the shared
// chewy-parser, downloads the bag image to Cloud Storage, and upserts the
// normalized Product into Firestore.
//
// IMPORTANT: Chewy uses behavioral anti-bot protection (Akamai). Running this
// from a datacenter IP typically yields HTTP 403. Run it from a residential IP
// (your machine) or through a proxy. Until then, `scripts/seed.ts` populates the
// database with hand-collected real data so the app works.
//
// Usage:
//   npx tsx scripts/scrape-chewy.ts --max 25
//   npx tsx scripts/scrape-chewy.ts --url https://www.chewy.com/.../dp/54691
//
// Requires: `npm i -D playwright && npx playwright install chromium`, plus
// Firebase credentials (service account or emulator) for the upsert step.

import { parseChewyHtml, normalizeToProduct } from "../src/lib/chewy-parser";
import { upsertProducts } from "./lib/firestore-admin";
import type { Product } from "../src/lib/types";

const CATEGORY_URL =
  "https://www.chewy.com/b/dry-food-294"; // dog dry food category

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  const max = parseInt(arg("max") ?? "25", 10);
  const singleUrl = arg("url");

  // Lazy import so the repo doesn't require Playwright unless scraping.
  let chromium;
  try {
    ({ chromium } = await import("playwright"));
  } catch {
    console.error(
      "Playwright is not installed. Run:\n  npm i -D playwright && npx playwright install chromium"
    );
    process.exit(1);
  }

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();

  // 1. Collect product URLs (or use the single provided URL).
  let urls: string[] = [];
  if (singleUrl) {
    urls = [singleUrl];
  } else {
    console.log(`Loading category: ${CATEGORY_URL}`);
    await page.goto(CATEGORY_URL, { waitUntil: "domcontentloaded" });
    urls = await page.$$eval('a[href*="/dp/"]', (els) =>
      Array.from(new Set(els.map((e) => (e as HTMLAnchorElement).href)))
    );
    urls = urls.slice(0, max);
  }
  console.log(`Found ${urls.length} product URL(s).`);

  // 2. Visit each, parse, normalize.
  const products: Product[] = [];
  for (const url of urls) {
    try {
      await page.goto(url, { waitUntil: "domcontentloaded" });
      // Chewy lazy-loads spec tables; nudge the page and wait briefly.
      await page.evaluate(() => window.scrollBy(0, 2000));
      await page.waitForTimeout(1500);
      const html = await page.content();
      const product = normalizeToProduct(parseChewyHtml(html, url));
      // TODO: download product.image.url and upload to Cloud Storage, then set
      // image.storagePath / image.url to the Storage download URL.
      products.push(product);
      console.log(`  ✓ ${product.brand} — ${product.name}`);
    } catch (err) {
      console.warn(`  ✗ ${url}: ${(err as Error).message}`);
    }
  }

  await browser.close();

  // 3. Upsert into Firestore (idempotent, keyed by product id).
  if (products.length) {
    await upsertProducts(products);
    console.log(`Upserted ${products.length} product(s) into Firestore.`);
  } else {
    console.log("No products parsed — likely blocked by Chewy anti-bot.");
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
