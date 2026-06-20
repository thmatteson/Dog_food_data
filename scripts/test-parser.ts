// Lightweight unit check for the Chewy parser against a saved HTML fixture.
// Run: npx tsx scripts/test-parser.ts   (exits non-zero on failure)

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { normalizeToProduct, parseChewyHtml } from "../src/lib/chewy-parser";

const html = readFileSync(
  join(process.cwd(), "data", "fixtures", "chewy-sample.html"),
  "utf8"
);

const raw = parseChewyHtml(html, "https://www.chewy.com/hills-prescription-diet-kd/dp/54691");
const product = normalizeToProduct(raw);

const checks: [string, unknown, unknown][] = [
  ["brand", product.brand, "Hill's Prescription Diet"],
  ["sku", product.chewy?.sku, "54691"],
  ["form", product.form, "dry"],
  ["lifeStage", product.lifeStage, "adult_maintenance"],
  ["isPrescription", product.isPrescription, true],
  ["indications includes renal", product.therapeuticIndications.includes("renal"), true],
  ["protein", product.guaranteedAnalysis.crudeProteinMin, 14.5],
  ["phosphorus", product.guaranteedAnalysis.phosphorus, 0.29],
  ["sodium", product.guaranteedAnalysis.sodium, 0.17],
  ["kcalPerKg", product.caloricContent.kcalPerKg, 4087],
  ["kcalPerCup", product.caloricContent.kcalPerCup, 387],
  ["ingredients parsed", product.ingredientList.length > 5, true],
];

let failed = 0;
for (const [label, got, want] of checks) {
  const ok = got === want;
  if (!ok) failed++;
  console.log(`${ok ? "✓" : "✗"} ${label}: ${JSON.stringify(got)}${ok ? "" : ` (expected ${JSON.stringify(want)})`}`);
}

if (failed) {
  console.error(`\n${failed} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll parser checks passed.");
