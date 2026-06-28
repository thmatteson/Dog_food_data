// Imports vet-focused nutrition data compiled by Claude for Chrome.
//
// Reads every JSON file in data/imports/, transforms each record (keyed by
// `_seedId`) into a partial-Product OVERRIDE, and writes the merged result to
// data/vet-overrides.generated.json. data/seed-products.ts layers these overrides
// on top of the hand-written base products at load time — so the base stays
// intact and re-running this is idempotent.
//
// Run: npm run import
//
// The Chrome shape is heterogeneous (Hill's gives dry-matter %, RC/Purina give
// as-fed GA with min/max + basis), so we normalize both into our schema:
//   dryMatterAnalysis  -> manufacturerDryMatter   (authoritative DM column)
//   guaranteedAnalysis -> guaranteedAnalysis + basis map (as-fed)

import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const IMPORTS_DIR = join(process.cwd(), "data", "imports");
const OUT_FILE = join(process.cwd(), "data", "vet-overrides.generated.json");

type Num = number | null | undefined;
const drop = <T extends object>(o: T): Partial<T> =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v != null)) as Partial<T>;

function transformDM(dm: Record<string, Num> | undefined) {
  if (!dm) return undefined;
  const keys = [
    "protein", "fat", "crudeFiber", "calcium", "phosphorus", "potassium",
    "sodium", "chloride", "magnesium", "omega3", "omega6", "taurine", "carnitinePpm",
  ];
  const out: Record<string, number> = {};
  for (const k of keys) if (dm[k] != null) out[k] = dm[k] as number;
  return Object.keys(out).length ? out : undefined;
}

function transformGA(cga: Record<string, Num | string> | undefined) {
  if (!cga) return undefined;
  const ga: Record<string, unknown> = {};
  const basis: Record<string, string> = {};
  const set = (k: string, v: Num) => {
    if (v != null) ga[k] = v;
  };
  set("crudeProteinMin", cga.crudeProteinMin as Num);
  set("crudeProteinMax", cga.crudeProteinMax as Num);
  set("crudeFatMin", cga.crudeFatMin as Num);
  set("crudeFiberMax", cga.crudeFiberMax as Num);
  set("moistureMax", cga.moistureMax as Num);
  for (const n of ["calcium", "phosphorus", "sodium", "magnesium"]) {
    set(n, cga[n] as Num);
    const b = cga[`${n}Basis`];
    if (b) basis[n] = b as string;
  }
  if (cga.ashMax != null) { ga.ash = cga.ashMax; basis.ash = "max"; }
  if (cga.potassiumMin != null) { ga.potassium = cga.potassiumMin; basis.potassium = "min"; }
  if (cga.epaDhaMin != null) { ga.epaDha = cga.epaDhaMin; basis.epaDha = "min"; }
  else if (cga.epaMin != null || cga.dhaMin != null) {
    ga.epaDha = ((cga.epaMin as number) || 0) + ((cga.dhaMin as number) || 0);
    basis.epaDha = "min";
  }
  if (Object.keys(basis).length) ga.basis = basis;
  return Object.keys(ga).length ? ga : undefined;
}

function transformCaloric(c: Record<string, Num> | undefined) {
  if (!c) return undefined;
  const out: Record<string, number> = {};
  for (const k of ["kcalPerKg", "kcalPerCup", "kcalPerCan"])
    if (c[k] != null) out[k] = c[k] as number;
  return Object.keys(out).length ? out : undefined;
}

interface ChromeRecord {
  _seedId?: string;
  guaranteedAnalysis?: Record<string, Num | string>;
  dryMatterAnalysis?: Record<string, Num>;
  perThousandKcal?: Record<string, Num>;
  caloricContent?: Record<string, Num>;
  ingredients?: string;
  medicalNotes?: string;
  aafcoStatement?: string;
  documents?: unknown[];
  brand?: string;
  name?: string;
}

const overrides: Record<string, Record<string, unknown>> = {};
let count = 0;
let skipped = 0;

for (const file of readdirSync(IMPORTS_DIR).filter((f) => f.endsWith(".json")).sort()) {
  const records: ChromeRecord[] = JSON.parse(
    readFileSync(join(IMPORTS_DIR, file), "utf8")
  );
  for (const r of records) {
    if (!r._seedId) {
      console.warn(`  ⚠ skipping record without _seedId: ${r.brand} ${r.name}`);
      skipped++;
      continue;
    }
    const ov: Record<string, unknown> = {};
    const ga = transformGA(r.guaranteedAnalysis);
    const dm = transformDM(r.dryMatterAnalysis);
    const cal = transformCaloric(r.caloricContent);
    const ptk = r.perThousandKcal ? drop(r.perThousandKcal) : undefined;
    if (ga) ov.guaranteedAnalysis = ga;
    if (dm) ov.manufacturerDryMatter = dm;
    if (cal) ov.caloricContent = cal;
    if (ptk && Object.keys(ptk).length) ov.perThousandKcal = ptk;
    if (r.ingredients) ov.ingredients = r.ingredients;
    if (r.medicalNotes) ov.medicalNotes = r.medicalNotes;
    if (r.aafcoStatement) ov.aafcoStatement = r.aafcoStatement;
    if (r.documents && r.documents.length) ov.documents = r.documents;

    // later files override earlier ones for the same seed id
    overrides[r._seedId] = { ...(overrides[r._seedId] || {}), ...ov };
    count++;
  }
}

writeFileSync(OUT_FILE, JSON.stringify(overrides, null, 2) + "\n", "utf8");
console.log(
  `Imported ${count} record(s) for ${Object.keys(overrides).length} product(s)` +
    (skipped ? `, skipped ${skipped}` : "") +
    `.\nWrote ${OUT_FILE}`
);
