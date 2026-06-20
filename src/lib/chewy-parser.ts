// Chewy product-page parser + normalizer. Shared by the standalone scraper
// (scripts/scrape-chewy.ts) and the scheduled Cloud Function. Kept free of any
// network or Firebase code so it can be unit-tested against saved HTML fixtures.
//
// Chewy renders guaranteed-analysis and nutritional info as labelled tables.
// We extract them by text rather than brittle CSS paths so minor markup changes
// don't break parsing. `parseChewyHtml` returns a raw record; `normalizeToProduct`
// maps it onto the app's Product schema and infers clinical attributes.

import * as cheerio from "cheerio";
import type {
  Form,
  GuaranteedAnalysis,
  LifeStage,
  Product,
  TherapeuticIndication,
} from "./types";

export interface RawChewyProduct {
  url: string;
  sku?: string;
  brand?: string;
  name?: string;
  price?: number;
  imageUrl?: string;
  ingredients?: string;
  // raw "Guaranteed Analysis" rows, e.g. { "Crude Protein": "21.0% min" }
  analysis: Record<string, string>;
  // raw "Nutritional Info / Caloric Content" text
  caloricText?: string;
  // Chewy attribute chips: food form, lifestage, special diet, breed size
  attributes: Record<string, string>;
}

/** Pull a leading number out of a string like "21.0% min" -> 21.0 */
export function firstNumber(s: string | undefined): number | null {
  if (!s) return null;
  const m = s.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

function tableUnder(
  $: cheerio.CheerioAPI,
  headingRegex: RegExp
): Record<string, string> {
  const out: Record<string, string> = {};
  // Find any element whose text matches the heading, then read sibling rows.
  $("*")
    .filter((_, el) => headingRegex.test($(el).text().trim()))
    .each((_, el) => {
      const scope = $(el).closest("section, div, table").length
        ? $(el).closest("section, div, table")
        : $(el).parent();
      scope.find("tr").each((__, tr) => {
        const cells = $(tr)
          .find("td, th")
          .map((___, td) => $(td).text().trim())
          .get();
        if (cells.length >= 2 && cells[0]) out[cells[0]] = cells.slice(1).join(" ");
      });
    });
  return out;
}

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

  const priceText = $('[data-testid="price"], [itemprop="price"]')
    .first()
    .text();
  const price = firstNumber(priceText) ?? undefined;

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

// ── Normalization helpers ───────────────────────────────────────────────────

function pct(analysis: Record<string, string>, ...keys: string[]): number | null {
  for (const want of keys) {
    for (const [k, v] of Object.entries(analysis)) {
      if (k.toLowerCase().includes(want.toLowerCase())) return firstNumber(v);
    }
  }
  return null;
}

export function inferForm(raw: RawChewyProduct): Form {
  const hay = `${raw.name ?? ""} ${raw.attributes["food form"] ?? ""}`.toLowerCase();
  if (/freeze.?dried/.test(hay)) return "freeze_dried";
  if (/\braw\b/.test(hay)) return "raw";
  if (/canned|wet|pate|stew|loaf|entr/.test(hay)) return "wet";
  return "dry";
}

export function inferLifeStage(raw: RawChewyProduct): LifeStage {
  const hay = `${raw.name ?? ""} ${
    raw.attributes["lifestage"] ?? raw.attributes["life stage"] ?? ""
  }`.toLowerCase();
  if (/puppy|growth/.test(hay)) return "growth";
  if (/all life|all stages/.test(hay)) return "all_life_stages";
  if (/gestation|lactation|repro/.test(hay)) return "gestation_lactation";
  return "adult_maintenance";
}

const INDICATION_KEYWORDS: [TherapeuticIndication, RegExp][] = [
  ["renal", /renal|kidney|\bk\/d\b|\bnf\b/i],
  ["hepatic", /hepatic|liver|\bl\/d\b/i],
  ["gi", /gastro|digest|\bi\/d\b|\ben\b|sensitive stomach/i],
  ["urinary", /urinary|\bc\/d\b|struvite|\bso\b/i],
  ["weight", /weight|metabolic|\br\/d\b|satiety|healthy weight/i],
  ["cardiac", /cardiac|heart|\bh\/d\b/i],
  ["dermatologic", /derm|skin|\bd\/d\b|allergen|hydrolyzed/i],
  ["diabetic", /diabet|glucose|\bw\/d\b/i],
  ["mobility", /mobility|joint|\bj\/d\b/i],
];

export function inferIndications(raw: RawChewyProduct): TherapeuticIndication[] {
  const hay = `${raw.name ?? ""} ${raw.attributes["special diet"] ?? ""}`;
  return INDICATION_KEYWORDS.filter(([, re]) => re.test(hay)).map(([i]) => i);
}

export function inferIsPrescription(raw: RawChewyProduct): boolean {
  const hay = `${raw.name ?? ""} ${raw.brand ?? ""} ${
    raw.attributes["special diet"] ?? ""
  }`.toLowerCase();
  return /prescription|veterinary diet|vet diet|\brx\b/.test(hay);
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Map a raw Chewy record onto the app's Product schema. Throws if essential
 *  fields (brand/name) are missing so the scraper can skip bad pages. */
export function normalizeToProduct(raw: RawChewyProduct): Product {
  if (!raw.brand || !raw.name) {
    throw new Error(`Missing brand/name for ${raw.url}`);
  }
  const ga: GuaranteedAnalysis = {
    crudeProteinMin: pct(raw.analysis, "protein"),
    crudeFatMin: pct(raw.analysis, "fat"),
    crudeFiberMax: pct(raw.analysis, "fiber"),
    moistureMax: pct(raw.analysis, "moisture"),
    calcium: pct(raw.analysis, "calcium"),
    phosphorus: pct(raw.analysis, "phosphorus"),
    sodium: pct(raw.analysis, "sodium"),
    magnesium: pct(raw.analysis, "magnesium"),
    linoleicAcid: pct(raw.analysis, "linoleic"),
  };

  const kcalPerKg = firstNumber(
    (raw.caloricText ?? "").match(/([\d,.]+)\s*kcal\/kg/i)?.[1]
  );
  const kcalPerCup = firstNumber(
    (raw.caloricText ?? "").match(/([\d,.]+)\s*kcal\/cup/i)?.[1]
  );

  const id = raw.sku ? `chewy-${raw.sku}` : slugify(`${raw.brand}-${raw.name}`);
  const ingredients = raw.ingredients ?? "";

  return {
    id,
    slug: slugify(`${raw.brand}-${raw.name}`),
    brand: raw.brand,
    productLine: raw.name.replace(raw.brand, "").trim(),
    name: raw.name,
    form: inferForm(raw),
    lifeStage: inferLifeStage(raw),
    isPrescription: inferIsPrescription(raw),
    therapeuticIndications: inferIndications(raw),
    guaranteedAnalysis: ga,
    caloricContent: { kcalPerKg, kcalPerCup },
    ingredients,
    ingredientList: ingredients
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    image: { url: raw.imageUrl ?? "", storagePath: null, alt: `${raw.brand} ${raw.name} bag` },
    chewy: { url: raw.url, sku: raw.sku ?? null, price: raw.price ?? null },
    sources: [
      {
        label: "Chewy product listing",
        url: raw.url,
        retrievedAt: new Date().toISOString().slice(0, 10),
      },
    ],
    scrapedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}
