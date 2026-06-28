import { buildAnalysisRows, buildExtendedRows, fmtPct } from "@/lib/dryMatter";
import type { DryMatterAnalysis, GuaranteedAnalysis } from "@/lib/types";

function fmtValue(value: number, unit: string): string {
  return unit === "%" ? fmtPct(value) : `${value} ${unit}`;
}

/** Guaranteed analysis with as-fed AND dry-matter columns. The dry-matter column
 *  prefers manufacturer-published values (marked ·) over computed ones.
 *  Phosphorus & sodium are emphasized (renal/cardiac); a second section lists
 *  vet-relevant nutrients not found on the consumer label. */
export default function GuaranteedAnalysisTable({
  ga,
  dm,
}: {
  ga: GuaranteedAnalysis;
  dm?: DryMatterAnalysis | null;
}) {
  const rows = buildAnalysisRows(ga, dm);
  const extended = buildExtendedRows(ga, dm);
  const anyPublished = rows.some((r) => r.dmbPublished);

  return (
    <div className="space-y-5">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="py-2 text-left font-medium">Nutrient</th>
            <th className="py-2 font-medium num">As-Fed</th>
            <th className="py-2 font-medium num">Dry Matter</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.key}
              className={`border-b border-slate-100 ${r.emphasized ? "bg-amber-50/60" : ""}`}
            >
              <td className="py-1.5 text-left text-slate-700">
                {r.label}
                {r.basis && (
                  <span className="ml-1 text-xs text-slate-400">({r.basis})</span>
                )}
                {r.emphasized && (
                  <span className="ml-1 text-xs text-amber-700" title="Clinically significant">
                    ★
                  </span>
                )}
              </td>
              <td className="py-1.5 num text-slate-900">{fmtPct(r.asFed)}</td>
              <td className="py-1.5 num font-medium text-slate-900">
                {fmtPct(r.dmb)}
                {r.dmbPublished && (
                  <span className="ml-0.5 text-teal-600" title="Manufacturer-published">
                    ·
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-xs text-slate-500">
        Dry-matter values marked <span className="font-semibold text-teal-600">·</span>{" "}
        are manufacturer-published{anyPublished ? "" : " when available"}; others are
        computed from as-fed % and moisture. ★ Phosphorus &amp; sodium highlighted for
        renal and cardiac patients.
      </p>

      {extended.length > 0 && (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Extended Nutrients (vet)
          </h3>
          <table className="w-full border-collapse text-sm">
            <tbody>
              {extended.map((r) => (
                <tr key={r.key} className="border-b border-slate-100">
                  <td className="py-1.5 text-left text-slate-700">{r.label}</td>
                  <td className="py-1.5 num font-medium text-slate-900">
                    {fmtValue(r.value, r.unit)}
                  </td>
                  <td className="py-1.5 text-right text-xs text-slate-400">{r.basis}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-slate-500">
            Values from manufacturer veterinary data — not typically on the consumer
            label.
          </p>
        </div>
      )}
    </div>
  );
}
