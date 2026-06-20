import type { Product } from "@/lib/types";

export default function MedicalNotes({ product }: { product: Product }) {
  return (
    <div className="space-y-3 text-sm text-slate-700">
      {product.medicalNotes && (
        <p className="leading-relaxed">{product.medicalNotes}</p>
      )}
      {product.aafcoStatement && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            AAFCO Statement
          </p>
          <p className="mt-1 text-sm italic leading-relaxed text-slate-600">
            {product.aafcoStatement}
          </p>
        </div>
      )}
    </div>
  );
}
