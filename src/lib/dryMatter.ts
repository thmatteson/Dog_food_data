// Dry-Matter-Basis (DMB) conversion — the single source of truth for this formula.
//
// Guaranteed-analysis values on a pet-food label are "as-fed" (moisture included).
// To compare foods of differing moisture (e.g. kibble vs canned) fairly, and to
// compare against AAFCO profiles, vets convert to a moisture-free "dry matter" basis:
//
//   dryMatter% = asFed% / (1 - moistureFraction)
//              = asFed% * 100 / (100 - moisture%)

import type { DryMatterAnalysis, GuaranteedAnalysis } from "./types";

/** Convert a single as-fed percentage to dry-matter basis. Returns null when
 *  inputs are missing or moisture is out of the valid [0, 100) range. */
export function toDryMatter(
  asFedPct: number | null | undefined,
  moisturePct: number | null | undefined
): number | null {
  if (asFedPct == null || moisturePct == null) return null;
  if (moisturePct < 0 || moisturePct >= 100) return null;
  return (asFedPct * 100) / (100 - moisturePct);
}

/** Format a percentage for display, or an em dash when not available. */
export function fmtPct(value: number | null | undefined, digits = 1): string {
  if (value == null || Number.isNaN(value)) return "—";
  return `${value.toFixed(digits)}%`;
}

export interface NutrientRow {
  key: string;
  label: string;
  asFed: number | null;
  dmb: number | null;
  /** true when the dry-matter value is manufacturer-published (vs computed) */
  dmbPublished?: boolean;
  /** guarantee basis annotation ("min" | "max") when known */
  basis?: "min" | "max";
  /** clinically emphasized rows (phosphorus, sodium) for renal/cardiac patients */
  emphasized?: boolean;
}

// main-table nutrients: how each maps onto the as-fed GA and the DM block
const MAIN: {
  key: string;
  label: string;
  ga: keyof GuaranteedAnalysis;
  dm?: keyof DryMatterAnalysis;
  defaultBasis?: "min" | "max";
  emphasized?: boolean;
}[] = [
  { key: "protein", label: "Crude Protein", ga: "crudeProteinMin", dm: "protein", defaultBasis: "min" },
  { key: "fat", label: "Crude Fat", ga: "crudeFatMin", dm: "fat", defaultBasis: "min" },
  { key: "fiber", label: "Crude Fiber", ga: "crudeFiberMax", dm: "crudeFiber", defaultBasis: "max" },
  { key: "moisture", label: "Moisture", ga: "moistureMax", defaultBasis: "max" },
  { key: "ash", label: "Ash", ga: "ash", defaultBasis: "max" },
  { key: "calcium", label: "Calcium", ga: "calcium", dm: "calcium" },
  { key: "phosphorus", label: "Phosphorus", ga: "phosphorus", dm: "phosphorus", emphasized: true },
  { key: "sodium", label: "Sodium", ga: "sodium", dm: "sodium", emphasized: true },
  { key: "magnesium", label: "Magnesium", ga: "magnesium", dm: "magnesium" },
  { key: "linoleic", label: "Linoleic Acid", ga: "linoleicAcid" },
];

/** Build guaranteed-analysis rows. The dry-matter column prefers the
 *  manufacturer-published value (`dm`), falling back to a value computed from
 *  as-fed % + moisture via {@link toDryMatter}. */
export function buildAnalysisRows(
  ga: GuaranteedAnalysis,
  dm?: DryMatterAnalysis | null
): NutrientRow[] {
  const m = ga.moistureMax;
  return MAIN.map((c): NutrientRow => {
    const asFed = (ga[c.ga] as number | null | undefined) ?? null;
    const published = c.dm ? (dm?.[c.dm] as number | null | undefined) ?? null : null;
    const dmb =
      c.key === "moisture" ? null : published ?? toDryMatter(asFed, m);
    return {
      key: c.key,
      label: c.label,
      asFed,
      dmb,
      dmbPublished: published != null,
      basis: ga.basis?.[c.key] ?? c.defaultBasis,
      emphasized: c.emphasized,
    };
  }).filter((r) => r.asFed != null || r.dmb != null);
}

export interface ExtendedRow {
  key: string;
  label: string;
  value: number;
  unit: string;
  basis: "Dry Matter" | "As-Fed";
}

// vet-relevant nutrients beyond the standard GA, mostly dry-matter basis
const EXTENDED: { key: string; label: string; dm?: keyof DryMatterAnalysis; ga?: keyof GuaranteedAnalysis; unit?: string }[] = [
  { key: "potassium", label: "Potassium", dm: "potassium", ga: "potassium" },
  { key: "chloride", label: "Chloride", dm: "chloride", ga: "chloride" },
  { key: "omega3", label: "Omega-3 Fatty Acids", dm: "omega3" },
  { key: "omega6", label: "Omega-6 Fatty Acids", dm: "omega6" },
  { key: "epaDha", label: "EPA + DHA", ga: "epaDha" },
  { key: "taurine", label: "Taurine", dm: "taurine", ga: "taurine" },
  { key: "carnitine", label: "L-Carnitine", dm: "carnitinePpm", unit: "ppm" },
];

/** Vet-focused nutrients not on the standard label (potassium, omega-3/6,
 *  taurine, L-carnitine, EPA+DHA). Prefers the dry-matter value, falling back to
 *  the as-fed guarantee; returns only nutrients that are actually present. */
export function buildExtendedRows(
  ga: GuaranteedAnalysis,
  dm?: DryMatterAnalysis | null
): ExtendedRow[] {
  const rows: ExtendedRow[] = [];
  for (const c of EXTENDED) {
    const dmVal = c.dm ? (dm?.[c.dm] as number | null | undefined) ?? null : null;
    const gaVal = c.ga ? (ga[c.ga] as number | null | undefined) ?? null : null;
    if (dmVal != null) {
      rows.push({ key: c.key, label: c.label, value: dmVal, unit: c.unit ?? "%", basis: "Dry Matter" });
    } else if (gaVal != null) {
      rows.push({ key: c.key, label: c.label, value: gaVal, unit: c.unit ?? "%", basis: "As-Fed" });
    }
  }
  return rows;
}
