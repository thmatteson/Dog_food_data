// Manufacturer scraper orchestrator.
//
//   discover product URLs (sitemap/listing) -> fetch via unlocker API ->
//   Claude structured extraction -> dedupe -> write audit artifact -> upsert
//
// Covers BOTH retail (non-prescription) and veterinary (prescription) lines.
// Fetching goes through a scraping/unlocker API (see scripts/lib/fetcher.ts);
// without one configured it falls back to direct fetch, which manufacturer
// anti-bot will block — so set SCRAPER_PROVIDER + SCRAPER_API_KEY in production.
//
// Usage:
//   npm run scrape:mfr -- --manufacturer hills --max 25            # one brand
//   npm run scrape:mfr -- --manufacturer all --max 40              # everything
//   npm run scrape:mfr -- --url https://www.hillspet.com/dog-food/... # single
//   add --dry-run to write the JSON artifact without upserting to Firestore.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { discoverUrls } from "./lib/discover";
import { fetchViaUnlocker, scraperConfigured } from "./lib/fetcher";
import { extractProduct } from "./lib/extract";
import { resolveManufacturers } from "./lib/manufacturers";
import { upsertProducts } from "./lib/firestore-admin";
import type { Product } from "../src/lib/types";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
function hasFlag(name: string): boolean {
  return process.argv.includes(`--${name}`);
}

async function main() {
  const mfrArg = arg("manufacturer");
  const single = arg("url");
  const max = parseInt(arg("max") ?? "25", 10);
  const dryRun = hasFlag("dry-run");

  if (!scraperConfigured()) {
    console.warn(
      "⚠ No unlocker provider configured (SCRAPER_PROVIDER + SCRAPER_API_KEY).\n" +
        "  Falling back to direct fetch — manufacturer anti-bot will likely block. See README.\n"
    );
  }

  const products: Product[] = [];

  if (single) {
    console.log(`Fetching ${single}`);
    const html = await fetchViaUnlocker(single, { render: true });
    const p = await extractProduct(html, single);
    if (p) {
      products.push(p);
      console.log(`  ✓ ${p.brand} — ${p.name}`);
    }
  } else {
    for (const mfr of resolveManufacturers(mfrArg)) {
      console.log(`\n== ${mfr.name} ==`);
      const urls = await discoverUrls(mfr, max);
      console.log(`  ${urls.length} product URL(s) discovered`);
      for (const url of urls) {
        try {
          const html = await fetchViaUnlocker(url, { render: mfr.render ?? true });
          const p = await extractProduct(html, url);
          if (p) {
            products.push(p);
            console.log(`  ✓ ${p.brand} — ${p.name}`);
          }
        } catch (e) {
          console.warn(`  ✗ ${url}: ${(e as Error).message}`);
        }
      }
    }
  }

  // dedupe by id (last write wins)
  const byId = new Map<string, Product>();
  for (const p of products) byId.set(p.id, p);
  const deduped = [...byId.values()];

  // audit artifact (review before/after upsert)
  const dir = join(process.cwd(), "data", "scraped");
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const file = join(dir, `${mfrArg ?? (single ? "single" : "all")}-${stamp}.json`);
  writeFileSync(file, JSON.stringify(deduped, null, 2) + "\n", "utf8");
  console.log(`\nParsed ${deduped.length} product(s). Wrote ${file}`);

  if (!deduped.length) return;
  if (dryRun) {
    console.log("Dry run — skipping Firestore upsert.");
    return;
  }
  try {
    await upsertProducts(deduped);
    console.log(`Upserted ${deduped.length} product(s) into Firestore.`);
  } catch (e) {
    console.warn(
      `Firestore upsert skipped (${(e as Error).message}). ` +
        "Configure credentials or use --dry-run; the JSON artifact is still written."
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
