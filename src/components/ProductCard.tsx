import Link from "next/link";
import Badge from "./Badge";
import {
  FORM_LABELS,
  INDICATION_LABELS,
  LIFE_STAGE_LABELS,
  type Product,
} from "@/lib/types";

/** Image-first card used in the visual browse grid (the bag-identification view). */
export default function ProductCard({ product }: { product: Product }) {
  const ga = product.guaranteedAnalysis;
  return (
    <Link
      href={`/products/${product.id}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
    >
      <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image.url}
          alt={product.image.alt ?? product.name}
          className="h-full w-full object-contain p-2 transition group-hover:scale-[1.02]"
          loading="lazy"
        />
        {product.isPrescription && (
          <span className="absolute left-2 top-2">
            <Badge tone="rose">Rx Diet</Badge>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-teal-700">
            {product.brand}
          </p>
          <h3 className="text-sm font-semibold leading-snug text-slate-900">
            {product.name}
          </h3>
        </div>
        <div className="mt-auto flex flex-wrap gap-1">
          <Badge tone="slate">{FORM_LABELS[product.form]}</Badge>
          <Badge tone="indigo">{LIFE_STAGE_LABELS[product.lifeStage]}</Badge>
          {product.therapeuticIndications.slice(0, 1).map((i) => (
            <Badge key={i} tone="amber">
              {INDICATION_LABELS[i]}
            </Badge>
          ))}
        </div>
        <p className="text-xs text-slate-500">
          Protein {ga.crudeProteinMin ?? "—"}% · Fat {ga.crudeFatMin ?? "—"}% · P{" "}
          {ga.phosphorus ?? "—"}%
        </p>
      </div>
    </Link>
  );
}
