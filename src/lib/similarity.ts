// "Similar foods" scoring — used to suggest alternatives when a product is
// unavailable or when switching diets. Compares foods on a dry-matter basis so
// moisture differences don't skew the result.

import { toDryMatter } from "./dryMatter";
import type { Product } from "./types";

interface Vector {
  protein: number | null;
  fat: number | null;
  fiber: number | null;
  phosphorus: number | null;
  sodium: number | null;
  kcalPerKg: number | null;
}

// Per-feature weights and the spread (≈ typical range) used to normalize each
// feature so they contribute comparably to the distance.
const FEATURES: { key: keyof Vector; weight: number; spread: number }[] = [
  { key: "protein", weight: 1.0, spread: 25 },
  { key: "fat", weight: 1.0, spread: 20 },
  { key: "fiber", weight: 0.6, spread: 10 },
  { key: "phosphorus", weight: 1.2, spread: 1.5 },
  { key: "sodium", weight: 1.0, spread: 0.8 },
  { key: "kcalPerKg", weight: 0.8, spread: 1500 },
];

function vectorFor(p: Product): Vector {
  const ga = p.guaranteedAnalysis;
  const m = ga.moistureMax;
  return {
    protein: toDryMatter(ga.crudeProteinMin, m),
    fat: toDryMatter(ga.crudeFatMin, m),
    fiber: toDryMatter(ga.crudeFiberMax, m),
    phosphorus: toDryMatter(ga.phosphorus ?? null, m),
    sodium: toDryMatter(ga.sodium ?? null, m),
    kcalPerKg: p.caloricContent.kcalPerKg ?? null,
  };
}

function distance(a: Vector, b: Vector): number {
  let sumSq = 0;
  let used = 0;
  for (const { key, weight, spread } of FEATURES) {
    const av = a[key];
    const bv = b[key];
    if (av == null || bv == null) continue; // skip features missing on either side
    const d = ((av - bv) / spread) * weight;
    sumSq += d * d;
    used += weight * weight;
  }
  if (used === 0) return Number.POSITIVE_INFINITY;
  // normalize by the features actually compared so sparse data isn't penalized
  return Math.sqrt(sumSq / used);
}

export interface SimilarResult {
  product: Product;
  score: number; // lower is more similar
}

/** Find the top-N most nutritionally similar products to `target`. Prefers the
 *  same life stage, then ranks by dry-matter nutrient distance. */
export function findSimilar(
  target: Product,
  all: Product[],
  limit = 4
): SimilarResult[] {
  const targetVec = vectorFor(target);
  return all
    .filter((p) => p.id !== target.id)
    .map((p) => {
      let score = distance(targetVec, vectorFor(p));
      // soft penalties keep results clinically sensible
      if (p.lifeStage !== target.lifeStage) score += 0.5;
      if (p.form !== target.form) score += 0.25;
      return { product: p, score };
    })
    .filter((r) => Number.isFinite(r.score))
    .sort((a, b) => a.score - b.score)
    .slice(0, limit);
}
