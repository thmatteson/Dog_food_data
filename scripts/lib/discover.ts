// Product-URL discovery for a manufacturer: read sitemaps (preferred) and/or
// crawl category/listing pages, keeping only URLs that match the product pattern.

import { fetchViaUnlocker } from "./fetcher";
import type { ManufacturerConfig } from "./manufacturers";

function absolutize(href: string, base: string): string {
  try {
    return new URL(href, base).toString();
  } catch {
    return href;
  }
}

export async function discoverUrls(
  mfr: ManufacturerConfig,
  max = 100
): Promise<string[]> {
  const urls = new Set<string>();

  for (const sm of mfr.sitemaps ?? []) {
    try {
      const xml = await fetchViaUnlocker(sm, { render: false });
      for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
        if (mfr.productUrlPattern.test(m[1])) urls.add(m[1]);
      }
    } catch (e) {
      console.warn(`  sitemap ${sm}: ${(e as Error).message}`);
    }
  }

  for (const lp of mfr.listingUrls ?? []) {
    try {
      const html = await fetchViaUnlocker(lp, { render: mfr.render ?? true });
      for (const m of html.matchAll(/href=["']([^"']+)["']/gi)) {
        const u = absolutize(m[1], lp);
        if (mfr.productUrlPattern.test(u)) urls.add(u.split("#")[0].split("?")[0]);
      }
    } catch (e) {
      console.warn(`  listing ${lp}: ${(e as Error).message}`);
    }
  }

  return [...urls].slice(0, max);
}
