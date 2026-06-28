# VetChow — Dog Food Nutrition Reference

A veterinary-facing web app for dog food nutritional data. Built for the clinic
workflow where **a client doesn't remember where they bought their dog's food but
knows what the bag looks like**: staff browse bags visually to identify the
product, then see its full guaranteed analysis, dry-matter-basis values,
medically relevant nutrients, sources, and diet recommendations.

## Features

- **Visual browse + filter** (`/`) — image-first grid of bag photos with search
  (brand / product / ingredient) and filters (brand, form, life stage, Rx,
  therapeutic indication). This is the bag-identification screen.
- **Product detail** (`/products/[id]`) — guaranteed analysis shown on both
  **as-fed and computed dry-matter** bases (phosphorus & sodium emphasized for
  renal/cardiac patients), caloric content, ingredients, medical notes, AAFCO
  statement, cited sources, and nutritionally **comparable foods**.
- **Recommendations** (`/recommend`) — pick a clinical condition (renal, cardiac,
  weight, GI, urinary, diabetic, …) to rank foods by nutritional fit, with
  therapeutic diets formulated for the condition prioritized and reasons shown.
- **Chewy scraper pipeline** — Playwright scraper + shared parser to ingest real
  product data, plus a scheduled Cloud Function for refreshes.

## Tech stack

- **Next.js 16** (App Router, TypeScript) + **Tailwind CSS** — clinical UI.
- **Firebase** — Firestore (data), Cloud Storage (bag images), App Hosting
  (deploy), Cloud Functions (scheduled updates).
- **Seed fallback**: with no Firebase configured, the app reads
  `data/seed-products.ts` directly, so it runs locally with zero backend.

## Quick start (no backend — seed mode)

```bash
npm install
npm run gen:images   # generate placeholder bag images (already committed)
npm run dev          # http://localhost:3000
```

The app serves the full UI from the curated dataset in `data/seed-products.ts`
(~20 real products across Hill's, Royal Canin, Purina Pro Plan, Blue Buffalo,
Stella & Chewy's — including renal, cardiac, GI, urinary, and weight diets).

## Running with Firebase (Firestore)

```bash
cp .env.example .env.local        # fill in or leave for emulator
firebase emulators:start          # Firestore on :8080, UI on :4000
FIRESTORE_EMULATOR_HOST=localhost:8080 npm run seed   # load data
FIRESTORE_EMULATOR_HOST=localhost:8080 npm run dev    # app reads Firestore
```

For a live project, set `FIREBASE_SERVICE_ACCOUNT` (or
`GOOGLE_APPLICATION_CREDENTIALS`) and `FIREBASE_PROJECT_ID`, then `npm run seed`.

## Scraping Chewy

> ⚠️ Chewy uses behavioral anti-bot protection and returns **HTTP 403** to
> datacenter IPs. Run the scraper from a residential IP (your machine) or via a
> proxy/scraping provider.

```bash
npm i -D playwright && npx playwright install chromium
npm run scrape -- --max 25                 # category crawl
npm run scrape -- --url https://www.chewy.com/.../dp/54691   # single product
```

- Parser/normalizer: `src/lib/chewy-parser.ts` (network-free, unit-tested).
- Parser test: `npm run test:parser` (runs against `data/fixtures/chewy-sample.html`).
- Scheduled refresh: `functions/src/index.ts` (`refreshChewyData`).

## Importing vet data (Claude for Chrome)

Manufacturer sites block datacenter IPs, so vet-focused nutrition data is compiled
with **Claude for Chrome** (residential IP / vet-portal logins) and imported here:

```bash
# 1. Paste Claude-for-Chrome JSON into data/imports/chrome-YYYYMMDD.json
#    (each record needs a "_seedId" matching a product id in data/seed-products.ts)
npm run import        # -> data/vet-overrides.generated.json (layered onto the seed)
```

`data/seed-products.ts` merges these overrides on top of the hand-written base
(manufacturer dry-matter analysis, extended nutrients, refreshed kcal, ingredients),
idempotently. See `scripts/import-chrome-data.ts`.

**Linking manufacturer PDFs (link-only):** to attach a veterinary nutrient-guide PDF,
add a `documents` array to the record — it renders as a "Veterinary Documents" link on
the product page. We link to the manufacturer's URL (no rehosting). Add this line to the
Claude-for-Chrome prompt so PDFs are captured automatically:

> *If a downloadable nutrient-guide or product-information PDF is linked on the page,
> include it as `documents: [{ label, type: "nutrient_guide", url, retrievedAt }]`.*

## Data model

`Product` (`src/lib/types.ts`) is the contract for the Firestore `products`
collection, the seed file, and the scraper. Key reusable logic:

- `src/lib/dryMatter.ts` — dry-matter-basis conversion (single source of truth).
- `src/lib/similarity.ts` — comparable-foods scoring.
- `src/lib/recommendations.ts` — condition → nutrient-threshold rules + ranking.

## Adding / updating products

- **Manually**: add an entry to `data/seed-products.ts` (a `make({...})` call),
  drop a bag image in `public/images/bags/<slug>.svg` (or set `image.url`), then
  `npm run seed` if using Firestore.
- **Swap placeholder images for real photos**: set `image.url` to a Storage
  download URL (the scraper uploads bag photos to Cloud Storage under `bags/`).
- **Via scraper**: run `npm run scrape` from an unblocked network; it upserts by
  product id (idempotent).

## Deploy

Firebase **App Hosting** (SSR Next.js so server components query Firestore and
recommendations run server-side):

```bash
firebase deploy --only firestore:rules,storage,functions
# App Hosting: connect the repo in the Firebase console (uses apphosting.yaml)
```

## Disclaimer

Nutritional values are compiled from manufacturer-published data and should be
re-verified against current labels before clinical use. This tool supports, and
does not replace, professional veterinary judgement.
