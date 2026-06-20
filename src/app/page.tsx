import { Suspense } from "react";
import FilterSidebar from "@/components/FilterSidebar";
import ProductCard from "@/components/ProductCard";
import SearchBar from "@/components/SearchBar";
import { applyFilters, getAllProducts, getFacets } from "@/lib/queries";
import type { Form, LifeStage, TherapeuticIndication } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function str(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default async function Home({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const sp = await searchParams;
  const [all, facets] = await Promise.all([getAllProducts(), getFacets()]);

  const products = applyFilters(all, {
    q: str(sp.q),
    brand: str(sp.brand),
    form: str(sp.form) as Form | undefined,
    lifeStage: str(sp.lifeStage) as LifeStage | undefined,
    prescription: str(sp.prescription) === "true" ? true : undefined,
    indication: str(sp.indication) as TherapeuticIndication | undefined,
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Identify a dog food
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse bags visually to match what a client describes, then open a product
          for its full nutritional and medical profile.
        </p>
      </div>

      <Suspense>
        <SearchBar />
      </Suspense>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_1fr]">
        <Suspense>
          <FilterSidebar
            brands={facets.brands}
            indications={facets.indications}
            resultCount={products.length}
          />
        </Suspense>

        <section>
          {products.length === 0 ? (
            <p className="rounded-lg border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              No foods match these filters.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {products.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
