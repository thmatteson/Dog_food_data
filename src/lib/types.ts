// Shared domain types. Firestore is schemaless, so this `Product` type is the
// contract that the seed data, scraper, queries, and UI all conform to.

export const FORMS = ["dry", "wet", "raw", "freeze_dried"] as const;
export type Form = (typeof FORMS)[number];

export const LIFE_STAGES = [
  "growth",
  "adult_maintenance",
  "all_life_stages",
  "gestation_lactation",
] as const;
export type LifeStage = (typeof LIFE_STAGES)[number];

// Therapeutic indications a vet might filter / recommend by.
export const THERAPEUTIC_INDICATIONS = [
  "renal",
  "hepatic",
  "gi",
  "urinary",
  "weight",
  "cardiac",
  "dermatologic",
  "diabetic",
  "mobility",
] as const;
export type TherapeuticIndication = (typeof THERAPEUTIC_INDICATIONS)[number];

// Guaranteed Analysis, expressed on an AS-FED basis (the label basis).
// protein/fat are minimums; fiber/moisture are maximums.
export interface GuaranteedAnalysis {
  crudeProteinMin: number | null;
  crudeProteinMax?: number | null; // some Rx diets cap protein (e.g. renal)
  crudeFatMin: number | null;
  crudeFiberMax: number | null;
  moistureMax: number | null;
  ash?: number | null;
  calcium?: number | null;
  phosphorus?: number | null; // renal-critical
  sodium?: number | null; // cardiac-critical
  potassium?: number | null;
  chloride?: number | null;
  magnesium?: number | null;
  linoleicAcid?: number | null;
  epaDha?: number | null;
  taurine?: number | null;
  // optional per-nutrient guarantee basis, keyed by row key ("phosphorus" -> "max")
  basis?: Record<string, "min" | "max">;
}

// Manufacturer-published "typical nutrient" analysis on a DRY-MATTER basis.
// When present this is the AUTHORITATIVE dry-matter column (preferred over a
// value computed from as-fed % + moisture). Sourced from vet product guides.
export interface DryMatterAnalysis {
  protein?: number | null;
  fat?: number | null;
  crudeFiber?: number | null;
  calcium?: number | null;
  phosphorus?: number | null;
  potassium?: number | null;
  sodium?: number | null;
  chloride?: number | null;
  magnesium?: number | null;
  omega3?: number | null;
  omega6?: number | null;
  taurine?: number | null;
  carnitinePpm?: number | null;
}

// Energy-basis nutrient values (grams per 1000 kcal) — the vet standard for
// comparing diets independent of caloric density. Reserved; populated from vet
// guides or computed via asFed% * 10000 / kcalPerKg.
export interface PerThousandKcal {
  protein?: number | null;
  fat?: number | null;
  phosphorus?: number | null;
  sodium?: number | null;
  calcium?: number | null;
  potassium?: number | null;
  magnesium?: number | null;
  omega3?: number | null;
}

// A linked document (e.g. a manufacturer veterinary nutrient-guide PDF) stored
// in Cloud Storage or linked by URL, surfaced for download on the product page.
export interface ProductDocument {
  label: string;
  type: "nutrient_guide" | "product_sheet" | "other";
  url: string; // Storage download URL or external manufacturer URL
  storagePath?: string | null; // set when rehosted in Cloud Storage
  retrievedAt: string;
}

export interface CaloricContent {
  kcalPerKg?: number | null;
  kcalPerCup?: number | null; // dry
  kcalPerCan?: number | null; // wet
}

export interface ProductImage {
  // Cloud Storage path once uploaded; `url` is what the UI renders. For the
  // local MVP `url` points at a file under /public/images/bags/.
  storagePath?: string | null;
  url: string;
  alt?: string;
}

export interface Source {
  label: string;
  url: string;
  retrievedAt: string; // ISO date
}

export interface Product {
  id: string;
  slug: string;
  brand: string;
  productLine: string;
  name: string;

  form: Form;
  lifeStage: LifeStage;
  breedSize?: string | null;

  isPrescription: boolean;
  therapeuticIndications: TherapeuticIndication[];
  aafcoStatement?: string | null;

  guaranteedAnalysis: GuaranteedAnalysis;
  manufacturerDryMatter?: DryMatterAnalysis | null;
  perThousandKcal?: PerThousandKcal | null;
  caloricContent: CaloricContent;

  ingredients: string;
  ingredientList: string[];
  medicalNotes?: string | null;

  image: ProductImage;
  documents?: ProductDocument[];
  chewy?: { url?: string | null; sku?: string | null; price?: number | null } | null;

  sources: Source[];
  scrapedAt?: string | null;
  updatedAt?: string | null;
}

// Human-readable labels for enum values used across the UI.
export const FORM_LABELS: Record<Form, string> = {
  dry: "Dry",
  wet: "Wet / Canned",
  raw: "Raw",
  freeze_dried: "Freeze-Dried",
};

export const LIFE_STAGE_LABELS: Record<LifeStage, string> = {
  growth: "Growth (Puppy)",
  adult_maintenance: "Adult Maintenance",
  all_life_stages: "All Life Stages",
  gestation_lactation: "Gestation / Lactation",
};

export const INDICATION_LABELS: Record<TherapeuticIndication, string> = {
  renal: "Renal / Kidney",
  hepatic: "Hepatic / Liver",
  gi: "Gastrointestinal",
  urinary: "Urinary",
  weight: "Weight Management",
  cardiac: "Cardiac",
  dermatologic: "Dermatologic / Skin",
  diabetic: "Diabetic",
  mobility: "Joint / Mobility",
};
