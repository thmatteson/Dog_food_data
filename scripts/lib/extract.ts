// Manufacturer product-page extractor.
//
// Strategy: gather page "signals" (JSON-LD, guaranteed/typical-analysis tables,
// ingredients, caloric text, PDF links) then hand them to Claude with the Product
// schema for structured extraction — one robust extractor across differently-built
// manufacturer sites. Falls back to a deterministic parser (parse-helpers) when
// ANTHROPIC_API_KEY is unset (offline tests) or the LLM call fails.

import * as cheerio from "cheerio";
import Anthropic from "@anthropic-ai/sdk";
import {
  normalizeRaw,
  slugify,
  tableUnder,
  type RawProduct,
} from "../../src/lib/parse-helpers";
import type { Product, ProductDocument } from "../../src/lib/types";

const EXTRACT_MODEL = process.env.EXTRACT_MODEL || "claude-sonnet-5";

interface Signals {
  raw: RawProduct;
  text: string;
}

function jsonLdProduct($: cheerio.CheerioAPI): Record<string, unknown> | null {
  let found: Record<string, unknown> | null = null;
  $('script[type="application/ld+json"]').each((_, el) => {
    if (found) return;
    try {
      const data = JSON.parse($(el).text());
      const nodes = Array.isArray(data)
        ? data
        : (data["@graph"] as unknown[]) ?? [data];
      for (const n of nodes as Record<string, unknown>[]) {
        const t = n?.["@type"];
        if (t === "Product" || (Array.isArray(t) && t.includes("Product"))) {
          found = n;
          break;
        }
      }
    } catch {
      /* ignore malformed JSON-LD */
    }
  });
  return found;
}

/** Collect the signals that matter for nutrition extraction. */
export function gatherSignals(html: string, url: string): Signals {
  const $ = cheerio.load(html);
  const ld = jsonLdProduct($);

  const ldBrand =
    typeof ld?.brand === "object"
      ? ((ld?.brand as Record<string, unknown>)?.name as string)
      : (ld?.brand as string);

  const brand =
    ldBrand ||
    $('meta[property="product:brand"]').attr("content") ||
    $('[itemprop="brand"]').first().text().trim() ||
    undefined;

  const name =
    (ld?.name as string) ||
    $('meta[property="og:title"]').attr("content") ||
    $("h1").first().text().trim() ||
    undefined;

  const imageUrl =
    (Array.isArray(ld?.image) ? (ld?.image as string[])[0] : (ld?.image as string)) ||
    $('meta[property="og:image"]').attr("content") ||
    undefined;

  // shortest element whose text starts with "Ingredients" is the label/heading;
  // the list is either inline after the label or in the next sibling.
  let ingredients: string | undefined;
  let bestLen = Infinity;
  $("*").each((_, el) => {
    const t = $(el).text().trim();
    if (!/^ingredients\b/i.test(t)) return;
    const inline = t.replace(/^ingredients:?\s*/i, "").trim();
    const val = inline || $(el).next().text().trim();
    if (val && t.length < bestLen) {
      bestLen = t.length;
      ingredients = val;
    }
  });

  const analysis = tableUnder($, /guaranteed analysis/i);
  const typicalAnalysis = tableUnder(
    $,
    /typical analysis|average analysis|typical nutrient|key nutrients|nutrient content|analytical constituents/i
  );

  // pick the most specific (shortest) element that carries a per-unit kcal figure
  let caloricText: string | undefined;
  $("*").each((_, el) => {
    const t = $(el).text().trim();
    if (/kcal\/(kg|cup|can)/i.test(t) && (!caloricText || t.length < caloricText.length)) {
      caloricText = t;
    }
  });
  if (caloricText) caloricText = caloricText.slice(0, 300);

  // PDF links -> documents
  const documents: ProductDocument[] = [];
  const today = new Date().toISOString().slice(0, 10);
  $('a[href$=".pdf"], a[href*=".pdf?"]').each((_, el) => {
    const href = $(el).attr("href");
    if (!href) return;
    const abs = new URL(href, url).toString();
    if (!documents.some((d) => d.url === abs)) {
      documents.push({
        label: $(el).text().trim() || "Manufacturer PDF",
        type: "nutrient_guide",
        url: abs,
        retrievedAt: today,
      });
    }
  });

  // shortest element that states the AAFCO nutritional-adequacy claim
  let aafcoStatement: string | undefined;
  $("*").each((_, el) => {
    const t = $(el).text().trim();
    if (
      /formulated to meet the nutritional levels|AAFCO Dog Food Nutrient Profiles/i.test(t) &&
      (!aafcoStatement || t.length < aafcoStatement.length)
    ) {
      aafcoStatement = t;
    }
  });
  if (aafcoStatement) aafcoStatement = aafcoStatement.slice(0, 400);

  const raw: RawProduct = {
    url,
    brand,
    name,
    imageUrl,
    ingredients,
    analysis,
    typicalAnalysis: Object.keys(typicalAnalysis).length ? typicalAnalysis : undefined,
    caloricText,
    attributes: {},
    documents: documents.length ? documents : undefined,
    aafcoStatement,
  };

  const serializeTable = (t: Record<string, string>) =>
    Object.entries(t)
      .map(([k, v]) => `  ${k}: ${v}`)
      .join("\n");

  const text = [
    `URL: ${url}`,
    `Brand: ${brand ?? "(unknown)"}`,
    `Name: ${name ?? "(unknown)"}`,
    aafcoStatement ? `AAFCO: ${aafcoStatement}` : "",
    caloricText ? `Caloric: ${caloricText}` : "",
    Object.keys(analysis).length ? `Guaranteed Analysis (as-fed):\n${serializeTable(analysis)}` : "",
    raw.typicalAnalysis ? `Typical/Average Analysis:\n${serializeTable(raw.typicalAnalysis)}` : "",
    ingredients ? `Ingredients: ${ingredients}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return { raw, text };
}

// JSON schema for the LLM tool call — the nutrition/classification fields Claude fills.
const NUM = { type: ["number", "null"] };
const PRODUCT_INPUT_SCHEMA = {
  type: "object",
  properties: {
    brand: { type: "string" },
    name: { type: "string" },
    productLine: { type: "string" },
    form: { type: "string", enum: ["dry", "wet", "raw", "freeze_dried"] },
    lifeStage: {
      type: "string",
      enum: ["growth", "adult_maintenance", "all_life_stages", "gestation_lactation"],
    },
    isPrescription: { type: "boolean" },
    therapeuticIndications: {
      type: "array",
      items: {
        type: "string",
        enum: ["renal", "hepatic", "gi", "urinary", "weight", "cardiac", "dermatologic", "diabetic", "mobility"],
      },
    },
    aafcoStatement: { type: ["string", "null"] },
    guaranteedAnalysis: {
      type: "object",
      properties: {
        crudeProteinMin: NUM, crudeProteinMax: NUM, crudeFatMin: NUM, crudeFiberMax: NUM,
        moistureMax: NUM, ash: NUM, calcium: NUM, phosphorus: NUM, sodium: NUM,
        potassium: NUM, chloride: NUM, magnesium: NUM, linoleicAcid: NUM, epaDha: NUM, taurine: NUM,
      },
    },
    manufacturerDryMatter: {
      type: "object",
      properties: {
        protein: NUM, fat: NUM, crudeFiber: NUM, calcium: NUM, phosphorus: NUM, potassium: NUM,
        sodium: NUM, chloride: NUM, magnesium: NUM, omega3: NUM, omega6: NUM, taurine: NUM, carnitinePpm: NUM,
      },
    },
    perThousandKcal: {
      type: "object",
      properties: { protein: NUM, fat: NUM, phosphorus: NUM, sodium: NUM, calcium: NUM, potassium: NUM, magnesium: NUM, omega3: NUM },
    },
    caloricContent: {
      type: "object",
      properties: { kcalPerKg: NUM, kcalPerCup: NUM, kcalPerCan: NUM },
    },
    ingredients: { type: "string" },
    medicalNotes: { type: ["string", "null"] },
  },
  required: ["brand", "name", "form", "lifeStage", "isPrescription", "guaranteedAnalysis", "caloricContent"],
} as const;

const SYSTEM =
  "You extract dog-food nutrition data from a product page into the given schema. " +
  "Use ONLY values explicitly present in the provided content. Put null for anything not stated — never guess or estimate. " +
  "Guaranteed-analysis values are as-fed %; a 'typical/average analysis' is usually dry-matter %. " +
  "isPrescription is true only for veterinary/prescription/therapeutic diets.";

function finalizeProduct(
  input: Record<string, unknown>,
  raw: RawProduct,
  url: string
): Product {
  const brand = (input.brand as string) || raw.brand;
  const name = (input.name as string) || raw.name;
  if (!brand || !name) throw new Error(`Missing brand/name for ${url}`);
  const today = new Date().toISOString().slice(0, 10);
  const ingredients = (input.ingredients as string) || raw.ingredients || "";

  return {
    id: slugify(`${brand}-${name}`),
    slug: slugify(`${brand}-${name}`),
    brand,
    name,
    productLine: (input.productLine as string) || name.replace(brand, "").trim(),
    form: (input.form as Product["form"]) || "dry",
    lifeStage: (input.lifeStage as Product["lifeStage"]) || "adult_maintenance",
    isPrescription: Boolean(input.isPrescription),
    therapeuticIndications:
      (input.therapeuticIndications as Product["therapeuticIndications"]) || [],
    aafcoStatement: (input.aafcoStatement as string) ?? raw.aafcoStatement ?? null,
    guaranteedAnalysis: (input.guaranteedAnalysis as Product["guaranteedAnalysis"]) || {
      crudeProteinMin: null, crudeFatMin: null, crudeFiberMax: null, moistureMax: null,
    },
    manufacturerDryMatter:
      (input.manufacturerDryMatter as Product["manufacturerDryMatter"]) || null,
    perThousandKcal: (input.perThousandKcal as Product["perThousandKcal"]) || null,
    caloricContent: (input.caloricContent as Product["caloricContent"]) || {},
    ingredients,
    ingredientList: ingredients.split(",").map((s) => s.trim()).filter(Boolean),
    medicalNotes: (input.medicalNotes as string) ?? null,
    image: { url: raw.imageUrl ?? "", storagePath: null, alt: `${brand} ${name} bag` },
    documents: raw.documents,
    chewy: null,
    sources: [{ label: `${brand} product page`, url, retrievedAt: today }],
    scrapedAt: `${today}T00:00:00.000Z`,
    updatedAt: today,
  };
}

async function extractWithClaude(
  signals: Signals,
  url: string,
  model: string
): Promise<Product | null> {
  const client = new Anthropic();
  const msg = await client.messages.create({
    model,
    max_tokens: 2000,
    system: SYSTEM,
    tools: [
      {
        name: "emit_product",
        description: "Emit the structured dog-food product record.",
        input_schema: PRODUCT_INPUT_SCHEMA as unknown as Anthropic.Tool.InputSchema,
      },
    ],
    tool_choice: { type: "tool", name: "emit_product" },
    messages: [{ role: "user", content: `Page content:\n\n${signals.text}` }],
  });
  const block = msg.content.find((b) => b.type === "tool_use");
  if (!block || block.type !== "tool_use") return null;
  return finalizeProduct(block.input as Record<string, unknown>, signals.raw, url);
}

/** Extract a Product from a manufacturer product page. Returns null if the page
 *  can't be parsed into a valid product (caller skips it). */
export async function extractProduct(
  html: string,
  url: string,
  opts: { deterministic?: boolean; model?: string } = {}
): Promise<Product | null> {
  const signals = gatherSignals(html, url);
  const useLLM = !opts.deterministic && Boolean(process.env.ANTHROPIC_API_KEY);

  if (useLLM) {
    try {
      const p = await extractWithClaude(signals, url, opts.model || EXTRACT_MODEL);
      if (p) return p;
    } catch (e) {
      console.warn(`  LLM extract failed (${(e as Error).message}); using fallback`);
    }
  }

  try {
    return normalizeRaw(signals.raw, { sourceLabel: `${signals.raw.brand ?? "Manufacturer"} product page` });
  } catch (e) {
    console.warn(`  skip ${url}: ${(e as Error).message}`);
    return null;
  }
}
