"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { CONDITION_RULES } from "@/lib/recommendations";
import { FORMS, FORM_LABELS, LIFE_STAGES, LIFE_STAGE_LABELS } from "@/lib/types";

/** Controls for the condition-based recommender; writes selections to the URL. */
export default function ConditionRecommender() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const active = params.get("condition") ?? "";
  const selectClass =
    "rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-teal-500";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {CONDITION_RULES.map((r) => (
          <button
            key={r.indication}
            onClick={() => setParam("condition", r.indication)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ring-1 ring-inset transition ${
              active === r.indication
                ? "bg-teal-700 text-white ring-teal-700"
                : "bg-white text-slate-700 ring-slate-300 hover:bg-slate-50"
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="text-xs font-medium uppercase tracking-wide text-slate-500">
          Refine
        </label>
        <select
          className={selectClass}
          value={params.get("lifeStage") ?? ""}
          onChange={(e) => setParam("lifeStage", e.target.value || null)}
        >
          <option value="">Any life stage</option>
          {LIFE_STAGES.map((l) => (
            <option key={l} value={l}>
              {LIFE_STAGE_LABELS[l]}
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          value={params.get("form") ?? ""}
          onChange={(e) => setParam("form", e.target.value || null)}
        >
          <option value="">Any form</option>
          {FORMS.map((f) => (
            <option key={f} value={f}>
              {FORM_LABELS[f]}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
