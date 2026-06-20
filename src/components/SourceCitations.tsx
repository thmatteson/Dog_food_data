import type { Product, Source } from "@/lib/types";

export default function SourceCitations({ product }: { product: Product }) {
  const sources: Source[] = [...product.sources];
  if (product.chewy?.url) {
    sources.push({
      label: "Chewy product listing",
      url: product.chewy.url,
      retrievedAt: product.updatedAt ?? "",
    });
  }
  if (sources.length === 0)
    return <p className="text-sm text-slate-500">No sources recorded.</p>;

  return (
    <ul className="space-y-2 text-sm">
      {sources.map((s, i) => (
        <li key={i} className="flex flex-col">
          <a
            href={s.url}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-teal-700 hover:underline"
          >
            {s.label} ↗
          </a>
          <span className="break-all text-xs text-slate-400">
            {s.url}
            {s.retrievedAt ? ` · retrieved ${s.retrievedAt}` : ""}
          </span>
        </li>
      ))}
    </ul>
  );
}
