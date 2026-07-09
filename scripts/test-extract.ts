// Offline unit check for the manufacturer extractor's deterministic path (no API
// key needed). Validates signal-gathering + normalization against a saved fixture.
// Run: npm run test:extract   (exits non-zero on failure)

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { extractProduct } from "./lib/extract";

const html = readFileSync(
  join(process.cwd(), "data", "fixtures", "manufacturer-sample.html"),
  "utf8"
);
const url = "https://www.hillspet.com/dog-food/sd-adult-chicken-barley-dry";

async function main() {
  const p = await extractProduct(html, url, { deterministic: true });
  if (!p) {
    console.error("✗ extractProduct returned null");
    process.exit(1);
  }

  const checks: [string, unknown, unknown][] = [
    ["brand", p.brand, "Hill's Science Diet"],
    ["form", p.form, "dry"],
    ["lifeStage", p.lifeStage, "adult_maintenance"],
    ["isPrescription (OTC)", p.isPrescription, false],
    ["as-fed protein", p.guaranteedAnalysis.crudeProteinMin, 19.5],
    ["as-fed phosphorus", p.guaranteedAnalysis.phosphorus, 0.5],
    ["DM phosphorus", p.manufacturerDryMatter?.phosphorus, 0.56],
    ["DM potassium", p.manufacturerDryMatter?.potassium, 0.72],
    ["DM omega-3", p.manufacturerDryMatter?.omega3, 0.35],
    ["kcalPerKg", p.caloricContent.kcalPerKg, 3651],
    ["kcalPerCup", p.caloricContent.kcalPerCup, 363],
    ["has AAFCO statement", Boolean(p.aafcoStatement), true],
    ["ingredients parsed", p.ingredientList.length > 5, true],
    ["captured PDF document", (p.documents?.length ?? 0) >= 1, true],
    [
      "PDF url absolutized",
      p.documents?.[0]?.url,
      "https://www.hillspet.com/media/pdf/sd-adult-chicken-barley-product-info.pdf",
    ],
  ];

  let failed = 0;
  for (const [label, got, want] of checks) {
    const ok = got === want;
    if (!ok) failed++;
    console.log(
      `${ok ? "✓" : "✗"} ${label}: ${JSON.stringify(got)}${ok ? "" : ` (expected ${JSON.stringify(want)})`}`
    );
  }

  if (failed) {
    console.error(`\n${failed} check(s) failed.`);
    process.exit(1);
  }
  console.log("\nAll extractor checks passed.");
}

main();
