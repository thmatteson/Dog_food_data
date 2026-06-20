"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  FORMS,
  FORM_LABELS,
  INDICATION_LABELS,
  LIFE_STAGES,
  LIFE_STAGE_LABELS,
  type TherapeuticIndication,
} from "@/lib/types";

interface Props {
  brands: string[];
  indications: TherapeuticIndication[];
  resultCount: number;
}

export default function FilterSidebar({ brands, indications, resultCount }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  function setParam(key: string, value: string | null) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const get = (k: string) => params.get(k) ?? "";
  const hasFilters = ["q", "brand", "form", "lifeStage", "prescription", "indication"].some(
    (k) => params.get(k)
  );

  const selectClass =
    "w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-900 outline-none focus:border-teal-500";

  return (
    <aside className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900">Filters</h2>
        <span className="text-xs text-slate-500">{resultCount} results</span>
      </div>

      <Field label="Brand">
        <select
          className={selectClass}
          value={get("brand")}
          onChange={(e) => setParam("brand", e.target.value || null)}
        >
          <option value="">All brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Form">
        <select
          className={selectClass}
          value={get("form")}
          onChange={(e) => setParam("form", e.target.value || null)}
        >
          <option value="">All forms</option>
          {FORMS.map((f) => (
            <option key={f} value={f}>
              {FORM_LABELS[f]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Life stage">
        <select
          className={selectClass}
          value={get("lifeStage")}
          onChange={(e) => setParam("lifeStage", e.target.value || null)}
        >
          <option value="">All life stages</option>
          {LIFE_STAGES.map((l) => (
            <option key={l} value={l}>
              {LIFE_STAGE_LABELS[l]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Therapeutic indication">
        <select
          className={selectClass}
          value={get("indication")}
          onChange={(e) => setParam("indication", e.target.value || null)}
        >
          <option value="">Any</option>
          {indications.map((i) => (
            <option key={i} value={i}>
              {INDICATION_LABELS[i]}
            </option>
          ))}
        </select>
      </Field>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={get("prescription") === "true"}
          onChange={(e) => setParam("prescription", e.target.checked ? "true" : null)}
          className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
        />
        Prescription / therapeutic diets only
      </label>

      {hasFilters && (
        <button
          onClick={() => router.replace(pathname, { scroll: false })}
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          Clear all filters
        </button>
      )}
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </label>
      {children}
    </div>
  );
}
