import Link from "next/link";
import { notFound } from "next/navigation";
import Badge from "@/components/Badge";
import CaloricContent from "@/components/CaloricContent";
import GuaranteedAnalysisTable from "@/components/GuaranteedAnalysisTable";
import IngredientsList from "@/components/IngredientsList";
import MedicalNotes from "@/components/MedicalNotes";
import SimilarFoods from "@/components/SimilarFoods";
import SourceCitations from "@/components/SourceCitations";
import { getAllProducts, getProduct } from "@/lib/queries";
import {
  FORM_LABELS,
  INDICATION_LABELS,
  LIFE_STAGE_LABELS,
} from "@/lib/types";

export const dynamic = "force-dynamic";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default async function ProductDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [product, all] = await Promise.all([getProduct(id), getAllProducts()]);
  if (!product) notFound();

  return (
    <div className="space-y-5">
      <Link href="/" className="text-sm text-teal-700 hover:underline">
        ← Back to browse
      </Link>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[300px_1fr]">
        {/* Left: bag image + quick facts */}
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={product.image.url}
              alt={product.image.alt ?? product.name}
              className="mx-auto aspect-[4/5] w-full object-contain"
            />
          </div>
          {product.chewy?.url && (
            <a
              href={product.chewy.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg border border-slate-200 bg-white px-3 py-2 text-center text-sm font-medium text-teal-700 hover:bg-slate-50"
            >
              View on Chewy ↗
            </a>
          )}
        </div>

        {/* Right: details */}
        <div className="space-y-5">
          <div>
            <p className="text-sm font-medium uppercase tracking-wide text-teal-700">
              {product.brand}
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {product.name}
            </h1>
            <p className="text-sm text-slate-500">{product.productLine}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="slate">{FORM_LABELS[product.form]}</Badge>
              <Badge tone="indigo">{LIFE_STAGE_LABELS[product.lifeStage]}</Badge>
              {product.isPrescription && <Badge tone="rose">Prescription / Rx</Badge>}
              {product.therapeuticIndications.map((i) => (
                <Badge key={i} tone="amber">
                  {INDICATION_LABELS[i]}
                </Badge>
              ))}
            </div>
          </div>

          <Section title="Guaranteed Analysis">
            <GuaranteedAnalysisTable
              ga={product.guaranteedAnalysis}
              dm={product.manufacturerDryMatter}
            />
          </Section>

          <Section title="Caloric Content">
            <CaloricContent caloric={product.caloricContent} />
          </Section>

          <Section title="Medical Notes">
            <MedicalNotes product={product} />
          </Section>

          <Section title="Ingredients">
            <IngredientsList ingredients={product.ingredients} />
          </Section>

          {product.documents && product.documents.length > 0 && (
            <Section title="Veterinary Documents">
              <ul className="space-y-2 text-sm">
                {product.documents.map((d, i) => (
                  <li key={i}>
                    <a
                      href={d.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 font-medium text-teal-700 hover:bg-slate-50"
                    >
                      <span aria-hidden>📄</span>
                      {d.label} (PDF) ↗
                    </a>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Sources & Citations">
            <SourceCitations product={product} />
          </Section>

          <Section title="Comparable Foods">
            <SimilarFoods product={product} all={all} />
          </Section>
        </div>
      </div>
    </div>
  );
}
