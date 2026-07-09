// Chewy product-page parser. Kept free of any network or Firebase code so it can
// be unit-tested against saved HTML fixtures. Extraction is text/label-driven
// (via shared helpers in parse-helpers.ts) rather than brittle CSS paths.

import * as cheerio from "cheerio";
import {
  firstNumber,
  normalizeRaw,
  tableUnder,
  type RawProduct,
} from "./parse-helpers";
import type { Product } from "./types";

// Re-export shared helpers for existing importers/tests that referenced them here.
export {
  firstNumber,
  inferForm,
  inferLifeStage,
  inferIndications,
  inferIsPrescription,
  slugify,
} from "./parse-helpers";

export type RawChewyProduct = RawProduct;

export function parseChewyHtml(html: string, url: string): RawChewyProduct {
  const $ = cheerio.load(html);

  const brand =
    $('[itemprop="brand"]').first().text().trim() ||
    $('meta[property="product:brand"]').attr("content") ||
    $('[data-testid="brand-name"]').first().text().trim() ||
    undefined;

  const name =
    $('meta[property="og:title"]').attr("content") ||
    $("h1").first().text().trim() ||
    undefined;

  const imageUrl =
    $('meta[property="og:image"]').attr("content") ||
    $("img#mainImage").attr("src") ||
    undefined;

  const price = firstNumber($('[data-testid="price"], [itemprop="price"]').first().text()) ?? undefined;

  // Ingredients: text following an "Ingredients" heading.
  let ingredients: string | undefined;
  $("*")
    .filter((_, el) => /^ingredients/i.test($(el).text().trim()))
    .each((_, el) => {
      const txt = $(el).next().text().trim() || $(el).parent().text().trim();
      if (txt && !ingredients) ingredients = txt.replace(/^ingredients:?\s*/i, "");
    });

  const analysis = tableUnder($, /guaranteed analysis/i);

  let caloricText: string | undefined;
  $("*")
    .filter((_, el) => /caloric content|kcal|metabolizable energy/i.test($(el).text()))
    .each((_, el) => {
      if (!caloricText) caloricText = $(el).text().trim();
    });

  // Attribute chips (Chewy lists "Food Form", "Lifestage", "Special Diet", ...).
  const attributes: Record<string, string> = {};
  $("tr").each((_, tr) => {
    const cells = $(tr)
      .find("td, th")
      .map((__, td) => $(td).text().trim())
      .get();
    if (cells.length >= 2 && /form|lifestage|life stage|special diet|breed size/i.test(cells[0])) {
      attributes[cells[0].toLowerCase()] = cells[1];
    }
  });

  const skuMatch = url.match(/\/dp\/(\d+)/);

  return {
    url,
    sku: skuMatch ? skuMatch[1] : undefined,
    brand,
    name,
    price,
    imageUrl,
    ingredients,
    analysis,
    caloricText,
    attributes,
  };
}

/** Map a raw Chewy record onto the Product schema (id keyed by Chewy SKU). */
export function normalizeToProduct(raw: RawChewyProduct): Product {
  const id = raw.sku ? `chewy-${raw.sku}` : undefined;
  return normalizeRaw(raw, {
    sourceLabel: "Chewy product listing",
    id,
    chewy: { url: raw.url, sku: raw.sku ?? null, price: raw.price ?? null },
  });
}
