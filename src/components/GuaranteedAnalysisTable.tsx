import { buildAnalysisRows, fmtPct } from "@/lib/dryMatter";
import type { GuaranteedAnalysis } from "@/lib/types";

/** Guaranteed analysis with as-fed AND computed dry-matter columns.
 *  Phosphorus and sodium rows are emphasized (renal/cardiac relevance). */
export default function GuaranteedAnalysisTable({
  ga,
}: {
  ga: GuaranteedAnalysis;
}) {
  const rows = buildAnalysisRows(ga);
  return (
    <div>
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
              className={`border-b border-slate-100 ${
                r.emphasized ? "bg-amber-50/60" : ""
              }`}
            >
              <td className="py-1.5 text-left text-slate-700">
                {r.label}
                {r.emphasized && (
                  <span className="ml-1 text-xs text-amber-700" title="Clinically significant">
                    ★
                  </span>
                )}
              </td>
              <td className="py-1.5 num text-slate-900">{fmtPct(r.asFed)}</td>
              <td className="py-1.5 num font-medium text-slate-900">
                {fmtPct(r.dmb)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-slate-500">
        Dry-matter values are computed from the as-fed guaranteed analysis using the
        moisture maximum. ★ Phosphorus &amp; sodium are highlighted for renal and
        cardiac patients.
      </p>
    </div>
  );
}
