// Dry-Matter-Basis (DMB) conversion — the single source of truth for this formula.
//
// Guaranteed-analysis values on a pet-food label are "as-fed" (moisture included).
// To compare foods of differing moisture (e.g. kibble vs canned) fairly, and to
// compare against AAFCO profiles, vets convert to a moisture-free "dry matter" basis:
//
//   dryMatter% = asFed% / (1 - moistureFraction)
//              = asFed% * 100 / (100 - moisture%)

import type { GuaranteedAnalysis } from "./types";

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
  /** clinically emphasized rows (phosphorus, sodium) for renal/cardiac patients */
  emphasized?: boolean;
}

/** Build the rows for a guaranteed-analysis table, computing the dry-matter
 *  column for every published nutrient via {@link toDryMatter}. */
export function buildAnalysisRows(ga: GuaranteedAnalysis): NutrientRow[] {
  const m = ga.moistureMax;
  const row = (
    key: string,
    label: string,
    asFed: number | null | undefined,
    emphasized = false
  ): NutrientRow => ({
    key,
    label,
    asFed: asFed ?? null,
    // moisture itself is not converted to a dry-matter value
    dmb: key === "moisture" ? null : toDryMatter(asFed ?? null, m),
    emphasized,
  });

  return [
    row("protein", "Crude Protein (min)", ga.crudeProteinMin),
    row("fat", "Crude Fat (min)", ga.crudeFatMin),
    row("fiber", "Crude Fiber (max)", ga.crudeFiberMax),
    row("moisture", "Moisture (max)", ga.moistureMax),
    row("calcium", "Calcium", ga.calcium),
    row("phosphorus", "Phosphorus", ga.phosphorus, true),
    row("sodium", "Sodium", ga.sodium, true),
    row("magnesium", "Magnesium", ga.magnesium),
    row("linoleic", "Linoleic Acid", ga.linoleicAcid),
  ].filter((r) => r.asFed != null);
}
