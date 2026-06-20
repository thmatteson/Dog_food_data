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
  crudeFatMin: number | null;
  crudeFiberMax: number | null;
  moistureMax: number | null;
  calcium?: number | null;
  phosphorus?: number | null; // renal-critical
  sodium?: number | null; // cardiac-critical
  magnesium?: number | null;
  linoleicAcid?: number | null;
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
  caloricContent: CaloricContent;

  ingredients: string;
  ingredientList: string[];
  medicalNotes?: string | null;

  image: ProductImage;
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
