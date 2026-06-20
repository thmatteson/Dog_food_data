import type { CaloricContent as Caloric } from "@/lib/types";

export default function CaloricContent({ caloric }: { caloric: Caloric }) {
  const items: { label: string; value: number | null | undefined; unit: string }[] = [
    { label: "Metabolizable Energy", value: caloric.kcalPerKg, unit: "kcal/kg" },
    { label: "Per Cup", value: caloric.kcalPerCup, unit: "kcal/cup" },
    { label: "Per Can", value: caloric.kcalPerCan, unit: "kcal/can" },
  ].filter((i) => i.value != null);

  if (items.length === 0)
    return <p className="text-sm text-slate-500">No caloric data available.</p>;

  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map((i) => (
        <div
          key={i.label}
          className="rounded-lg border border-slate-200 bg-slate-50 p-3"
        >
          <dt className="text-xs text-slate-500">{i.label}</dt>
          <dd className="num text-lg font-semibold text-slate-900">
            {i.value} <span className="text-xs font-normal text-slate-500">{i.unit}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
