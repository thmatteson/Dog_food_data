// Manufacturer scrape configs. Each covers BOTH retail (non-prescription) and
// veterinary (prescription) lines — the app needs both. URL patterns are
// best-effort starting points; tune them against the first live run since site
// structures change.

export interface ManufacturerConfig {
  key: string;
  name: string;
  /** sitemap URLs (preferred discovery — robust to layout changes) */
  sitemaps?: string[];
  /** category/listing pages to scrape product links from (fallback discovery) */
  listingUrls?: string[];
  /** which discovered URLs are product pages */
  productUrlPattern: RegExp;
  /** whether product pages need JS rendering */
  render?: boolean;
}

export const MANUFACTURERS: Record<string, ManufacturerConfig> = {
  hills: {
    key: "hills",
    name: "Hill's",
    sitemaps: ["https://www.hillspet.com/sitemap.xml"],
    listingUrls: [
      "https://www.hillspet.com/dog-food", // Science Diet (retail)
      "https://www.hillspet.com/prescription-diet/dog-food", // Prescription Diet (Rx)
    ],
    productUrlPattern: /hillspet\.com\/dog-food\/[a-z0-9-]+$/i,
  },
  royalcanin: {
    key: "royalcanin",
    name: "Royal Canin",
    listingUrls: [
      "https://www.royalcanin.com/us/dogs/products", // retail
      "https://www.royalcanin.com/us/dogs/products/vet-products", // veterinary
    ],
    productUrlPattern:
      /royalcanin\.com\/us\/dogs\/products\/(retail-products|vet-products|breed-health-nutrition|size-health-nutrition)\/[a-z0-9-]+/i,
  },
  purina: {
    key: "purina",
    name: "Purina Pro Plan",
    listingUrls: [
      "https://www.proplan.com/dogs/products", // Pro Plan retail
      "https://www.purina.com/pro-plan-vet/diets/products/dog-food", // PPVD (Rx)
    ],
    productUrlPattern:
      /(proplan\.com\/dogs\/products\/|proplanvetdirect\.com\/|purina\.com\/pro-plan-vet\/diets\/products\/)[a-z0-9-]+/i,
  },
  bluebuffalo: {
    key: "bluebuffalo",
    name: "Blue Buffalo",
    listingUrls: ["https://bluebuffalo.com/dog-food/"],
    productUrlPattern: /bluebuffalo\.com\/dog-food\/[a-z0-9-]+/i,
  },
};

export function resolveManufacturers(arg?: string): ManufacturerConfig[] {
  if (!arg || arg === "all") return Object.values(MANUFACTURERS);
  const cfg = MANUFACTURERS[arg];
  if (!cfg) {
    throw new Error(
      `Unknown manufacturer "${arg}". Options: ${Object.keys(MANUFACTURERS).join(", ")}, all`
    );
  }
  return [cfg];
}
