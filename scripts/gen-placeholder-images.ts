// Generates a simple, distinct SVG "bag" placeholder for each seed product so the
// image-first visual browse looks realistic before real bag photos are scraped.
// Real photos (uploaded to Cloud Storage by the scraper) replace these later.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { seedProducts } from "../data/seed-products";

const OUT_DIR = join(process.cwd(), "public", "images", "bags");
mkdirSync(OUT_DIR, { recursive: true });

// Stable brand palette (bag base / accent band).
const BRAND_COLORS: Record<string, [string, string]> = {
  "Hill's Science Diet": ["#0b5d7a", "#f0a500"],
  "Hill's Prescription Diet": ["#13343b", "#d9544d"],
  "Royal Canin": ["#7a1f2b", "#e0c068"],
  "Royal Canin Veterinary Diet": ["#4a1f2b", "#c9a34e"],
  "Purina Pro Plan": ["#1b3a6b", "#e23b2e"],
  "Purina Pro Plan Veterinary Diets": ["#13294b", "#d24f3e"],
  "Blue Buffalo": ["#16557f", "#8fb43a"],
  "Stella & Chewy's": ["#3a2a16", "#d98a2b"],
};

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function wrap(text: string, max = 18): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > max) {
      if (cur) lines.push(cur.trim());
      cur = w;
    } else {
      cur += " " + w;
    }
  }
  if (cur) lines.push(cur.trim());
  return lines.slice(0, 4);
}

for (const p of seedProducts) {
  const [base, accent] = BRAND_COLORS[p.brand] ?? ["#334155", "#94a3b8"];
  const nameLines = wrap(p.name.replace(/\(.*\)/, "").trim());
  const rx = p.isPrescription;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="400" viewBox="0 0 320 400" role="img" aria-label="${esc(p.brand)} ${esc(p.name)}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${base}"/>
      <stop offset="1" stop-color="${base}dd"/>
    </linearGradient>
  </defs>
  <rect width="320" height="400" fill="#f1f5f9"/>
  <!-- bag body -->
  <path d="M70 40 q90 -18 180 0 l0 320 q-90 16 -180 0 Z" fill="url(#g)" stroke="#00000022" stroke-width="2"/>
  <!-- crimped top -->
  <path d="M70 40 q90 -18 180 0 l0 14 q-90 -16 -180 0 Z" fill="#00000033"/>
  <!-- accent band -->
  <rect x="62" y="150" width="196" height="70" fill="${accent}" opacity="0.95"/>
  <text x="160" y="120" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="17" font-weight="700">${esc(p.brand)}</text>
  ${nameLines
    .map(
      (l, i) =>
        `<text x="160" y="${182 + i * 20}" text-anchor="middle" fill="#1f2937" font-family="Arial, sans-serif" font-size="14" font-weight="600">${esc(l)}</text>`
    )
    .join("\n  ")}
  <text x="160" y="300" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="12" opacity="0.85">${esc(p.productLine)}</text>
  <text x="160" y="330" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="11" opacity="0.7">Dog Food • ${p.form.replace("_", "-")}</text>
  ${
    rx
      ? `<g><rect x="20" y="24" width="86" height="26" rx="13" fill="#b91c1c"/><text x="63" y="42" text-anchor="middle" fill="#fff" font-family="Arial, sans-serif" font-size="12" font-weight="700">Rx DIET</text></g>`
      : ""
  }
</svg>`;

  writeFileSync(join(OUT_DIR, `${p.slug}.svg`), svg, "utf8");
}

console.log(
  `Generated ${seedProducts.length} placeholder bag images in public/images/bags/`
);
