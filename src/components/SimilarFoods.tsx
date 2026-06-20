import Link from "next/link";
import Badge from "./Badge";
import { FORM_LABELS, type Product } from "@/lib/types";
import { findSimilar } from "@/lib/similarity";

/** "Find a comparable food" — nutritionally similar alternatives, useful when a
 *  product is unavailable or for diet transitions. */
export default function SimilarFoods({
  product,
  all,
}: {
  product: Product;
  all: Product[];
}) {
  const similar = findSimilar(product, all, 4);
  if (similar.length === 0) return null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {similar.map(({ product: p }) => (
        <Link
          key={p.id}
          href={`/products/${p.id}`}
          className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-2 transition hover:border-teal-300 hover:shadow-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={p.image.url}
            alt={p.image.alt ?? p.name}
            className="h-16 w-14 shrink-0 rounded object-contain"
            loading="lazy"
          />
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wide text-teal-700">
              {p.brand}
            </p>
            <p className="truncate text-sm font-semibold text-slate-900">{p.name}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              <Badge tone="slate">{FORM_LABELS[p.form]}</Badge>
              {p.isPrescription && <Badge tone="rose">Rx</Badge>}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
