// Shared, network-free parsing/normalization helpers used by both the Chewy
// parser (src/lib/chewy-parser.ts) and the manufacturer extractor's deterministic
// fallback (src/lib/extract.ts). Kept pure so it can be unit-tested against saved
// HTML fixtures.

import * as cheerio from "cheerio";
import type {
  DryMatterAnalysis,
  Form,
  GuaranteedAnalysis,
  LifeStage,
  Product,
  ProductDocument,
  TherapeuticIndication,
} from "./types";

/** A source-agnostic raw product record produced by any site parser. */
export interface RawProduct {
  url: string;
  sku?: string;
  brand?: string;
  name?: string;
  price?: number;
  imageUrl?: string;
  ingredients?: string;
  /** as-fed "Guaranteed Analysis" rows, e.g. { "Crude Protein": "21.0% min" } */
  analysis: Record<string, string>;
  /** manufacturer "Typical / Average Analysis" rows (dry-matter), when present */
  typicalAnalysis?: Record<string, string>;
  /** free text containing caloric content ("3651 kcal/kg, 363 kcal/cup") */
  caloricText?: string;
  /** attribute chips: food form, lifestage, special diet, breed size */
  attributes: Record<string, string>;
  /** linked PDFs (nutrient guides / product sheets) */
  documents?: ProductDocument[];
  aafcoStatement?: string;
}

/** Pull a leading number out of a string like "21.0% min" -> 21.0 */
export function firstNumber(s: string | undefined | null): number | null {
  if (!s) return null;
  const m = s.replace(/,/g, "").match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

/** Read key/value rows from any table that sits under a heading matching the
 *  regex — resilient to markup changes vs. brittle CSS selectors. */
export function tableUnder(
  $: cheerio.CheerioAPI,
  headingRegex: RegExp
): Record<string, string> {
  const out: Record<string, string> = {};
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

/** First numeric value whose row label contains any of `keys`. */
export function pct(
  analysis: Record<string, string> | undefined,
  ...keys: string[]
): number | null {
  if (!analysis) return null;
  for (const want of keys) {
    for (const [k, v] of Object.entries(analysis)) {
      if (k.toLowerCase().includes(want.toLowerCase())) return firstNumber(v);
    }
  }
  return null;
}

export function inferForm(raw: RawProduct): Form {
  const hay = `${raw.name ?? ""} ${raw.attributes["food form"] ?? ""}`.toLowerCase();
  if (/freeze.?dried/.test(hay)) return "freeze_dried";
  if (/\braw\b/.test(hay)) return "raw";
  if (/canned|wet|pate|stew|loaf|entr/.test(hay)) return "wet";
  return "dry";
}

export function inferLifeStage(raw: RawProduct): LifeStage {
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

export function inferIndications(raw: RawProduct): TherapeuticIndication[] {
  const hay = `${raw.name ?? ""} ${raw.attributes["special diet"] ?? ""}`;
  return INDICATION_KEYWORDS.filter(([, re]) => re.test(hay)).map(([i]) => i);
}

export function inferIsPrescription(raw: RawProduct): boolean {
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

function dryMatterFrom(
  typical: Record<string, string> | undefined
): DryMatterAnalysis | null {
  if (!typical) return null;
  const dm: DryMatterAnalysis = {
    protein: pct(typical, "protein"),
    fat: pct(typical, "fat"),
    crudeFiber: pct(typical, "fiber"),
    calcium: pct(typical, "calcium"),
    phosphorus: pct(typical, "phosphorus"),
    potassium: pct(typical, "potassium"),
    sodium: pct(typical, "sodium"),
    chloride: pct(typical, "chloride"),
    magnesium: pct(typical, "magnesium"),
    omega3: pct(typical, "omega-3", "omega 3"),
    omega6: pct(typical, "omega-6", "omega 6"),
    taurine: pct(typical, "taurine"),
  };
  return Object.values(dm).some((v) => v != null) ? dm : null;
}

export interface NormalizeOptions {
  sourceLabel: string;
  id?: string;
  chewy?: Product["chewy"];
  /** injectable ISO date (YYYY-MM-DD) for deterministic tests */
  today?: string;
}

/** Map a source-agnostic raw record onto the app's Product schema. Throws if
 *  essential fields (brand/name) are missing so callers can skip bad pages. */
export function normalizeRaw(raw: RawProduct, opts: NormalizeOptions): Product {
  if (!raw.brand || !raw.name) {
    throw new Error(`Missing brand/name for ${raw.url}`);
  }
  const today = opts.today ?? new Date().toISOString().slice(0, 10);

  const ga: GuaranteedAnalysis = {
    crudeProteinMin: pct(raw.analysis, "protein"),
    crudeFatMin: pct(raw.analysis, "fat"),
    crudeFiberMax: pct(raw.analysis, "fiber"),
    moistureMax: pct(raw.analysis, "moisture"),
    ash: pct(raw.analysis, "ash"),
    calcium: pct(raw.analysis, "calcium"),
    phosphorus: pct(raw.analysis, "phosphorus"),
    sodium: pct(raw.analysis, "sodium"),
    potassium: pct(raw.analysis, "potassium"),
    magnesium: pct(raw.analysis, "magnesium"),
    linoleicAcid: pct(raw.analysis, "linoleic"),
  };

  const caloric = raw.caloricText ?? "";
  const kcalPerKg = firstNumber(caloric.match(/([\d,.]+)\s*kcal\/kg/i)?.[1]);
  const kcalPerCup = firstNumber(caloric.match(/([\d,.]+)\s*kcal\/cup/i)?.[1]);
  const kcalPerCan = firstNumber(caloric.match(/([\d,.]+)\s*kcal\/can/i)?.[1]);

  const ingredients = raw.ingredients ?? "";
  const id = opts.id ?? slugify(`${raw.brand}-${raw.name}`);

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
    aafcoStatement: raw.aafcoStatement ?? null,
    guaranteedAnalysis: ga,
    manufacturerDryMatter: dryMatterFrom(raw.typicalAnalysis),
    caloricContent: { kcalPerKg, kcalPerCup, kcalPerCan },
    ingredients,
    ingredientList: ingredients.split(",").map((s) => s.trim()).filter(Boolean),
    image: {
      url: raw.imageUrl ?? "",
      storagePath: null,
      alt: `${raw.brand} ${raw.name} bag`,
    },
    documents: raw.documents,
    chewy: opts.chewy ?? null,
    sources: [{ label: opts.sourceLabel, url: raw.url, retrievedAt: today }],
    scrapedAt: `${today}T00:00:00.000Z`,
    updatedAt: today,
  };
}
