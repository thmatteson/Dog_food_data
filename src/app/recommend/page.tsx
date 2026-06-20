import { Suspense } from "react";
import Link from "next/link";
import Badge from "@/components/Badge";
import ConditionRecommender from "@/components/ConditionRecommender";
import { getConditionRule, recommendForCondition } from "@/lib/recommendations";
import { applyFilters, getAllProducts } from "@/lib/queries";
import {
  FORM_LABELS,
  LIFE_STAGE_LABELS,
  THERAPEUTIC_INDICATIONS,
  type Form,
  type LifeStage,
  type TherapeuticIndication,
} from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

function isIndication(v: string | undefined): v is TherapeuticIndication {
  return !!v && (THERAPEUTIC_INDICATIONS as readonly string[]).includes(v);
}

export default async function RecommendPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const condition = str(sp.condition);
  const all = await getAllProducts();

  const pool = applyFilters(all, {
    form: str(sp.form) as Form | undefined,
    lifeStage: str(sp.lifeStage) as LifeStage | undefined,
  });

  const recs = isIndication(condition)
    ? recommendForCondition(condition, pool)
    : [];
  const rule = isIndication(condition) ? getConditionRule(condition) : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Diet recommendations
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Select a clinical condition to rank foods by nutritional fit. Therapeutic
          diets formulated for the condition are prioritized.
        </p>
      </div>

      <Suspense>
        <ConditionRecommender />
      </Suspense>

      {rule && (
        <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
          <span className="font-semibold">{rule.label}:</span> {rule.summary}
        </div>
      )}

      {!condition && (
        <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          Choose a condition above to see ranked recommendations.
        </p>
      )}

      {condition && recs.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
          No suitable foods found for these criteria.
        </p>
      )}

      <ol className="space-y-3">
        {recs.map((r, idx) => (
          <li key={r.product.id}>
            <Link
              href={`/products/${r.product.id}`}
              className="flex gap-3 rounded-xl border border-slate-200 bg-white p-3 transition hover:border-teal-300 hover:shadow-sm"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-slate-600">
                {idx + 1}
              </span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={r.product.image.url}
                alt={r.product.image.alt ?? r.product.name}
                className="h-20 w-16 shrink-0 rounded object-contain"
                loading="lazy"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
                  {r.product.brand}
                </p>
                <p className="font-semibold text-slate-900">{r.product.name}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge tone="slate">{FORM_LABELS[r.product.form]}</Badge>
                  <Badge tone="indigo">
                    {LIFE_STAGE_LABELS[r.product.lifeStage]}
                  </Badge>
                  {r.isFormulatedForCondition && <Badge tone="green">Formulated</Badge>}
                </div>
                {r.reasons.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
                    {r.reasons.map((reason, i) => (
                      <li key={i} className="flex items-center gap-1">
                        <span className="text-green-600">✓</span>
                        {reason}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
