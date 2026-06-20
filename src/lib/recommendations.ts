// Condition-based recommendations. Given a clinical condition, rank foods by
// how well their dry-matter nutrient profile fits established dietary goals, and
// surface prescription/therapeutic diets formulated for that indication.
//
// NOTE: This is a decision-support aid, not a substitute for veterinary
// judgement. Thresholds are directional and based on general guidance.

import { toDryMatter } from "./dryMatter";
import { INDICATION_LABELS, type Product, type TherapeuticIndication } from "./types";

interface ScoredNutrients {
  proteinDmb: number | null;
  fatDmb: number | null;
  fiberDmb: number | null;
  phosphorusDmb: number | null;
  sodiumDmb: number | null;
  kcalPerKg: number | null;
}

function nutrients(p: Product): ScoredNutrients {
  const ga = p.guaranteedAnalysis;
  const m = ga.moistureMax;
  return {
    proteinDmb: toDryMatter(ga.crudeProteinMin, m),
    fatDmb: toDryMatter(ga.crudeFatMin, m),
    fiberDmb: toDryMatter(ga.crudeFiberMax, m),
    phosphorusDmb: toDryMatter(ga.phosphorus ?? null, m),
    sodiumDmb: toDryMatter(ga.sodium ?? null, m),
    kcalPerKg: p.caloricContent.kcalPerKg ?? null,
  };
}

export interface ConditionRule {
  indication: TherapeuticIndication;
  label: string;
  summary: string;
  // returns added score (higher = better fit) and human-readable reasons
  score: (n: ScoredNutrients) => { points: number; reasons: string[] };
}

// Helper: reward when a value is below/above a target; null values score 0.
const below = (v: number | null, target: number, pts: number, why: string) =>
  v != null && v <= target ? { p: pts, r: [why] } : { p: 0, r: [] };
const above = (v: number | null, target: number, pts: number, why: string) =>
  v != null && v >= target ? { p: pts, r: [why] } : { p: 0, r: [] };

function combine(...parts: { p: number; r: string[] }[]) {
  return parts.reduce(
    (acc, x) => ({ points: acc.points + x.p, reasons: [...acc.reasons, ...x.r] }),
    { points: 0, reasons: [] as string[] }
  );
}

export const CONDITION_RULES: ConditionRule[] = [
  {
    indication: "renal",
    label: INDICATION_LABELS.renal,
    summary: "Restricted phosphorus and moderated, high-quality protein.",
    score: (n) =>
      combine(
        below(n.phosphorusDmb, 0.5, 3, "Low phosphorus (≤0.5% DMB)"),
        below(n.phosphorusDmb, 0.8, 1, "Reduced phosphorus"),
        below(n.proteinDmb, 30, 1, "Moderated protein")
      ),
  },
  {
    indication: "cardiac",
    label: INDICATION_LABELS.cardiac,
    summary: "Reduced sodium to limit fluid retention.",
    score: (n) =>
      combine(
        below(n.sodiumDmb, 0.25, 3, "Low sodium (≤0.25% DMB)"),
        below(n.sodiumDmb, 0.4, 1, "Reduced sodium")
      ),
  },
  {
    indication: "weight",
    label: INDICATION_LABELS.weight,
    summary: "Lower fat and calories with higher fiber for satiety.",
    score: (n) =>
      combine(
        below(n.fatDmb, 12, 2, "Low fat (≤12% DMB)"),
        above(n.fiberDmb, 8, 2, "High fiber (≥8% DMB)"),
        below(n.kcalPerKg, 3400, 1, "Lower caloric density")
      ),
  },
  {
    indication: "gi",
    label: INDICATION_LABELS.gi,
    summary: "Lower fat and digestible ingredients for GI sensitivity.",
    score: (n) =>
      combine(
        below(n.fatDmb, 15, 2, "Moderated fat for digestibility"),
        below(n.fiberDmb, 4, 1, "Low fiber / low residue")
      ),
  },
  {
    indication: "urinary",
    label: INDICATION_LABELS.urinary,
    summary: "Controlled minerals to support urinary health.",
    score: (n) =>
      combine(
        below(n.phosphorusDmb, 0.9, 1, "Controlled phosphorus"),
        below(n.sodiumDmb, 0.4, 1, "Moderated sodium")
      ),
  },
  {
    indication: "diabetic",
    label: INDICATION_LABELS.diabetic,
    summary: "Higher fiber and moderated fat to support glycemic control.",
    score: (n) =>
      combine(
        above(n.fiberDmb, 7, 2, "High fiber (≥7% DMB)"),
        below(n.fatDmb, 14, 1, "Moderated fat")
      ),
  },
  {
    indication: "hepatic",
    label: INDICATION_LABELS.hepatic,
    summary: "Moderated, high-quality protein and controlled copper.",
    score: (n) => combine(below(n.proteinDmb, 28, 2, "Moderated protein")),
  },
  {
    indication: "dermatologic",
    label: INDICATION_LABELS.dermatologic,
    summary: "Supports skin and coat (limited antigens, essential fatty acids).",
    score: () => combine(),
  },
  {
    indication: "mobility",
    label: INDICATION_LABELS.mobility,
    summary: "Joint support with controlled calories.",
    score: (n) => combine(below(n.kcalPerKg, 3600, 1, "Controlled calories")),
  },
];

export function getConditionRule(indication: TherapeuticIndication): ConditionRule {
  return (
    CONDITION_RULES.find((r) => r.indication === indication) ?? CONDITION_RULES[0]
  );
}

export interface Recommendation {
  product: Product;
  score: number;
  reasons: string[];
  isFormulatedForCondition: boolean;
}

/** Rank `products` for a given condition. Foods explicitly formulated for the
 *  indication (prescription/therapeutic) are boosted to the top. */
export function recommendForCondition(
  indication: TherapeuticIndication,
  products: Product[]
): Recommendation[] {
  const rule = getConditionRule(indication);
  return products
    .map((p) => {
      const { points, reasons } = rule.score(nutrients(p));
      const formulated = p.therapeuticIndications.includes(indication);
      let score = points;
      const allReasons = [...reasons];
      if (formulated) {
        score += 5;
        allReasons.unshift(
          `Therapeutic diet formulated for ${rule.label.toLowerCase()}`
        );
      }
      return {
        product: p,
        score,
        reasons: allReasons,
        isFormulatedForCondition: formulated,
      };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score);
}
