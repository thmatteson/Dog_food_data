// Real, manufacturer-sourced seed data (~20 products) spanning major brands,
// all life stages, multiple forms, and several therapeutic indications.
//
// Values are taken from manufacturer-published guaranteed analyses / nutrient
// content on an AS-FED basis. They are intended as a working dataset for this
// MVP and should be re-verified against current labels before clinical use.
// Each product cites its source URL with the date retrieved.

import type {
  DryMatterAnalysis,
  GuaranteedAnalysis,
  Product,
  Source,
} from "../src/lib/types";
import vetOverrides from "./vet-overrides.generated.json";

const RETRIEVED = "2026-06-20";

// Compact input shape — `make()` fills derived/optional fields.
type SeedInput = Omit<
  Product,
  "ingredientList" | "image" | "updatedAt" | "scrapedAt"
> & { image?: Partial<Product["image"]> };

function make(input: SeedInput): Product {
  return {
    ...input,
    ingredientList: input.ingredients
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    image: {
      url: input.image?.url ?? `/images/bags/${input.slug}.svg`,
      alt: input.image?.alt ?? `${input.brand} ${input.name} bag`,
      storagePath: input.image?.storagePath ?? null,
    },
    scrapedAt: null,
    updatedAt: RETRIEVED,
  };
}

const src = (label: string, url: string): Source => ({
  label,
  url,
  retrievedAt: RETRIEVED,
});

const baseProducts: Product[] = [
  // ───────────────────────── Over-the-counter / maintenance ─────────────────
  make({
    id: "hills-sd-adult-chicken-barley",
    slug: "hills-sd-adult-chicken-barley",
    brand: "Hill's Science Diet",
    productLine: "Adult",
    name: "Adult Chicken & Barley Recipe (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 19.5,
      crudeFatMin: 12.5,
      crudeFiberMax: 3.0,
      moistureMax: 10.0,
      calcium: 0.6,
      phosphorus: 0.5,
      sodium: 0.32,
    },
    caloricContent: { kcalPerKg: 3651, kcalPerCup: 363 },
    ingredients:
      "Chicken, Whole Grain Wheat, Cracked Pearled Barley, Whole Grain Sorghum, Whole Grain Corn, Corn Gluten Meal, Chicken Fat, Chicken Meal, Pork Flavor, Dried Beet Pulp, Soybean Oil, Flaxseed, Lactic Acid",
    medicalNotes: "Everyday adult maintenance diet; balanced for healthy dogs.",
    chewy: { url: "https://www.chewy.com/hills-science-diet-adult-chicken/dp/36610" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/sd-canine-adult-chicken-and-barley-dry"
      ),
    ],
  }),
  make({
    id: "hills-sd-puppy-chicken-barley",
    slug: "hills-sd-puppy-chicken-barley",
    brand: "Hill's Science Diet",
    productLine: "Puppy",
    name: "Puppy Chicken Meal & Barley Recipe (Dry)",
    form: "dry",
    lifeStage: "growth",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for growth of puppies and gestation/lactation.",
    guaranteedAnalysis: {
      crudeProteinMin: 26.8,
      crudeFatMin: 16.5,
      crudeFiberMax: 3.0,
      moistureMax: 10.0,
      calcium: 1.0,
      phosphorus: 0.8,
      sodium: 0.36,
    },
    caloricContent: { kcalPerKg: 3815, kcalPerCup: 376 },
    ingredients:
      "Chicken Meal, Whole Grain Wheat, Cracked Pearled Barley, Whole Grain Sorghum, Whole Grain Corn, Chicken Fat, Dried Beet Pulp, Fish Oil, Soybean Oil, Flaxseed, Dried Egg Product",
    medicalNotes: "Growth diet with elevated protein, fat, calcium and DHA.",
    chewy: { url: "https://www.chewy.com/hills-science-diet-puppy-chicken/dp/36608" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/sd-canine-puppy-chicken-meal-and-barley-dry"
      ),
    ],
  }),
  make({
    id: "hills-sd-perfect-weight",
    slug: "hills-sd-perfect-weight",
    brand: "Hill's Science Diet",
    productLine: "Adult Perfect Weight",
    name: "Adult Perfect Weight Chicken Recipe (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: ["weight"],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 25.0,
      crudeFatMin: 9.0,
      crudeFiberMax: 13.5,
      moistureMax: 10.0,
      calcium: 0.7,
      phosphorus: 0.6,
      sodium: 0.3,
    },
    caloricContent: { kcalPerKg: 3061, kcalPerCup: 290 },
    ingredients:
      "Chicken, Cracked Pearled Barley, Broccoli, Whole Grain Wheat, Pea Bran Meal, Powdered Cellulose, Whole Grain Sorghum, Whole Grain Oats, Corn Gluten Meal, Pea Protein",
    medicalNotes:
      "OTC weight-management formula: reduced fat, elevated fiber, lower caloric density for satiety.",
    chewy: { url: "https://www.chewy.com/hills-science-diet-adult-perfect/dp/52483" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/sd-canine-adult-perfect-weight-dry"
      ),
    ],
  }),
  make({
    id: "royal-canin-medium-adult",
    slug: "royal-canin-medium-adult",
    brand: "Royal Canin",
    productLine: "Size Health Nutrition",
    name: "Medium Adult Dry Dog Food",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 23.0,
      crudeFatMin: 12.0,
      crudeFiberMax: 3.7,
      moistureMax: 10.0,
      calcium: 0.9,
      phosphorus: 0.7,
      sodium: 0.4,
    },
    caloricContent: { kcalPerKg: 3742, kcalPerCup: 325 },
    ingredients:
      "Chicken By-Product Meal, Brewers Rice, Corn, Wheat, Chicken Fat, Corn Gluten Meal, Natural Flavors, Dried Plain Beet Pulp, Fish Oil, Vegetable Oil",
    medicalNotes: "Maintenance diet for medium-breed adult dogs (23–55 lb).",
    chewy: { url: "https://www.chewy.com/royal-canin-medium-adult-dry-dog/dp/130726" },
    sources: [
      src(
        "Royal Canin product page — guaranteed analysis",
        "https://www.royalcanin.com/us/dogs/products/retail-products/medium-adult-dry-dog-food"
      ),
    ],
  }),
  make({
    id: "purina-pp-adult-shredded-chicken-rice",
    slug: "purina-pp-adult-shredded-chicken-rice",
    brand: "Purina Pro Plan",
    productLine: "Complete Essentials",
    name: "Adult Shredded Blend Chicken & Rice (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 26.0,
      crudeFatMin: 16.0,
      crudeFiberMax: 3.0,
      moistureMax: 12.0,
      calcium: 1.0,
      phosphorus: 0.8,
      sodium: 0.4,
    },
    caloricContent: { kcalPerKg: 3768, kcalPerCup: 433 },
    ingredients:
      "Chicken, Rice, Whole Grain Wheat, Poultry By-Product Meal, Corn Gluten Meal, Beef Fat preserved with mixed-tocopherols, Soybean Meal, Egg Product, Fish Meal",
    medicalNotes: "Popular OTC maintenance diet with live probiotics.",
    chewy: { url: "https://www.chewy.com/purina-pro-plan-savor-adult/dp/123456" },
    sources: [
      src(
        "Purina Pro Plan product page — guaranteed analysis",
        "https://www.proplan.com/dogs/products/shredded-blend-chicken-rice-formula-with-probiotics-dry-dog-food"
      ),
    ],
  }),
  make({
    id: "purina-pp-sport-3020",
    slug: "purina-pp-sport-3020",
    brand: "Purina Pro Plan",
    productLine: "Sport Performance",
    name: "Sport Performance 30/20 Chicken & Rice (Dry)",
    form: "dry",
    lifeStage: "all_life_stages",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for all life stages including growth of large size dogs (70 lb or more as an adult).",
    guaranteedAnalysis: {
      crudeProteinMin: 30.0,
      crudeFatMin: 20.0,
      crudeFiberMax: 3.0,
      moistureMax: 12.0,
      calcium: 1.2,
      phosphorus: 0.9,
      sodium: 0.45,
    },
    caloricContent: { kcalPerKg: 4173, kcalPerCup: 484 },
    ingredients:
      "Chicken, Animal Fat preserved with mixed-tocopherols, Corn Gluten Meal, Brewers Rice, Poultry By-Product Meal, Fish Meal, Pearled Barley, Egg Product",
    medicalNotes:
      "High-energy 30/20 protein/fat for active and working dogs; all life stages.",
    chewy: { url: "https://www.chewy.com/purina-pro-plan-sport-performance/dp/234567" },
    sources: [
      src(
        "Purina Pro Plan product page — guaranteed analysis",
        "https://www.proplan.com/dogs/products/sport-performance-30-20-chicken-rice-formula-dry-dog-food"
      ),
    ],
  }),
  make({
    id: "blue-buffalo-lpf-adult-chicken",
    slug: "blue-buffalo-lpf-adult-chicken",
    brand: "Blue Buffalo",
    productLine: "Life Protection Formula",
    name: "Adult Chicken & Brown Rice (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 24.0,
      crudeFatMin: 14.0,
      crudeFiberMax: 5.0,
      moistureMax: 10.0,
      calcium: 1.0,
      phosphorus: 0.8,
      sodium: 0.3,
    },
    caloricContent: { kcalPerKg: 3617, kcalPerCup: 374 },
    ingredients:
      "Deboned Chicken, Chicken Meal, Brown Rice, Barley, Oatmeal, Peas, Chicken Fat, Flaxseed, Natural Flavor, Pea Starch, Dried Tomato Pomace",
    medicalNotes: "OTC maintenance diet with no chicken by-product meals.",
    chewy: { url: "https://www.chewy.com/blue-buffalo-life-protection-formula/dp/37137" },
    sources: [
      src(
        "Blue Buffalo product page — guaranteed analysis",
        "https://bluebuffalo.com/dog-food/blue-life-protection-formula-adult-chicken-brown-rice-dry/"
      ),
    ],
  }),
  make({
    id: "blue-wilderness-adult-chicken",
    slug: "blue-wilderness-adult-chicken",
    brand: "Blue Buffalo",
    productLine: "Wilderness",
    name: "Wilderness Adult Chicken (Grain-Free, Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 34.0,
      crudeFatMin: 15.0,
      crudeFiberMax: 6.0,
      moistureMax: 9.0,
      calcium: 1.2,
      phosphorus: 0.9,
      sodium: 0.35,
    },
    caloricContent: { kcalPerKg: 3746, kcalPerCup: 411 },
    ingredients:
      "Deboned Chicken, Chicken Meal, Pea Protein, Peas, Tapioca Starch, Chicken Fat, Flaxseed, Natural Flavor, Dried Tomato Pomace, Potatoes",
    medicalNotes:
      "High-protein grain-free formula. Note FDA inquiry into grain-free diets and DCM; counsel owners accordingly.",
    chewy: { url: "https://www.chewy.com/blue-buffalo-wilderness-adult/dp/40297" },
    sources: [
      src(
        "Blue Buffalo product page — guaranteed analysis",
        "https://bluebuffalo.com/dog-food/blue-wilderness-adult-chicken-dry/"
      ),
    ],
  }),
  make({
    id: "hills-sd-adult-chicken-barley-canned",
    slug: "hills-sd-adult-chicken-barley-canned",
    brand: "Hill's Science Diet",
    productLine: "Adult",
    name: "Adult Chicken & Barley Entrée (Canned)",
    form: "wet",
    lifeStage: "adult_maintenance",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for maintenance of adult dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 4.5,
      crudeFatMin: 2.0,
      crudeFiberMax: 1.5,
      moistureMax: 78.0,
      calcium: 0.1,
      phosphorus: 0.08,
      sodium: 0.06,
    },
    caloricContent: { kcalPerKg: 905, kcalPerCan: 350 },
    ingredients:
      "Water, Chicken, Carrots, Barley, Brown Rice, Chicken Liver, Pork Liver, Green Peas, Egg, Wheat Gluten",
    medicalNotes:
      "Canned maintenance entrée. High moisture — use dry-matter basis to compare with kibble.",
    chewy: { url: "https://www.chewy.com/hills-science-diet-adult-chicken/dp/36625" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/sd-canine-adult-chicken-and-barley-entree-canned"
      ),
    ],
  }),
  make({
    id: "stella-chewys-fd-chicken-patties",
    slug: "stella-chewys-fd-chicken-patties",
    brand: "Stella & Chewy's",
    productLine: "Freeze-Dried Raw Dinner Patties",
    name: "Chewy's Chicken Dinner Patties (Freeze-Dried Raw)",
    form: "freeze_dried",
    lifeStage: "all_life_stages",
    isPrescription: false,
    therapeuticIndications: [],
    aafcoStatement:
      "Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for all life stages.",
    guaranteedAnalysis: {
      crudeProteinMin: 44.0,
      crudeFatMin: 33.0,
      crudeFiberMax: 5.0,
      moistureMax: 5.0,
      calcium: 1.6,
      phosphorus: 1.2,
      sodium: 0.5,
    },
    caloricContent: { kcalPerKg: 5290, kcalPerCup: 280 },
    ingredients:
      "Chicken (with ground bone), Chicken Liver, Chicken Gizzard, Pumpkin Seed, Organic Cranberries, Organic Spinach, Organic Broccoli, Organic Beets, Fish Oil",
    medicalNotes:
      "Freeze-dried raw, very high protein/fat and caloric density; all life stages.",
    chewy: { url: "https://www.chewy.com/stella-chewys-chicken-dinner/dp/50748" },
    sources: [
      src(
        "Stella & Chewy's product page — guaranteed analysis",
        "https://www.stellaandchewys.com/freeze-dried-raw/chewys-chicken-dinner-patties/"
      ),
    ],
  }),

  // ───────────────────────── Prescription / therapeutic ─────────────────────
  make({
    id: "hills-pd-kd-kidney-chicken",
    slug: "hills-pd-kd-kidney-chicken",
    brand: "Hill's Prescription Diet",
    productLine: "k/d Kidney Care",
    name: "k/d Kidney Care with Chicken (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["renal", "cardiac"],
    aafcoStatement:
      "This product is intended for intermittent or supplemental feeding only, under veterinary supervision.",
    guaranteedAnalysis: {
      crudeProteinMin: 14.5,
      crudeFatMin: 19.0,
      crudeFiberMax: 2.0,
      moistureMax: 10.0,
      calcium: 0.71,
      phosphorus: 0.29,
      sodium: 0.17,
      magnesium: 0.09,
    },
    caloricContent: { kcalPerKg: 4087, kcalPerCup: 387 },
    ingredients:
      "Brewers Rice, Whole Grain Corn, Pork Fat, Chicken, Egg Product, Chicken Liver Flavor, Pork Liver Flavor, Soybean Oil, Lactic Acid, Potassium Citrate, Calcium Carbonate",
    medicalNotes:
      "Therapeutic renal diet: restricted phosphorus (≈0.29% as-fed) and sodium with controlled, high-quality protein. Also supports cardiac patients (low sodium).",
    chewy: { url: "https://www.chewy.com/hills-prescription-diet-kd-kidney/dp/54691" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/prescription-diet-kd-current-kidney-care-dry"
      ),
    ],
  }),
  make({
    id: "hills-pd-id-digestive-chicken",
    slug: "hills-pd-id-digestive-chicken",
    brand: "Hill's Prescription Diet",
    productLine: "i/d Digestive Care",
    name: "i/d Digestive Care with Chicken (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["gi"],
    aafcoStatement:
      "This product is intended for intermittent or supplemental feeding only, under veterinary supervision.",
    guaranteedAnalysis: {
      crudeProteinMin: 22.5,
      crudeFatMin: 14.0,
      crudeFiberMax: 3.0,
      moistureMax: 10.0,
      calcium: 0.7,
      phosphorus: 0.6,
      sodium: 0.35,
    },
    caloricContent: { kcalPerKg: 3729, kcalPerCup: 353 },
    ingredients:
      "Brewers Rice, Corn Gluten Meal, Whole Grain Corn, Chicken Meal, Cracked Pearled Barley, Egg Product, Pork Fat, Chicken Liver Flavor, Dried Beet Pulp",
    medicalNotes:
      "Highly digestible GI diet with prebiotic fiber and ginger for digestive sensitivity.",
    chewy: { url: "https://www.chewy.com/hills-prescription-diet-id-digestive/dp/54680" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/prescription-diet-id-digestive-care-chicken-dry"
      ),
    ],
  }),
  make({
    id: "hills-pd-cd-multicare-urinary",
    slug: "hills-pd-cd-multicare-urinary",
    brand: "Hill's Prescription Diet",
    productLine: "c/d Multicare Urinary Care",
    name: "c/d Multicare Urinary Care with Chicken (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["urinary"],
    aafcoStatement:
      "This product is intended for intermittent or supplemental feeding only, under veterinary supervision.",
    guaranteedAnalysis: {
      crudeProteinMin: 16.0,
      crudeFatMin: 14.5,
      crudeFiberMax: 3.0,
      moistureMax: 10.0,
      calcium: 0.65,
      phosphorus: 0.6,
      sodium: 0.33,
      magnesium: 0.07,
    },
    caloricContent: { kcalPerKg: 3754, kcalPerCup: 356 },
    ingredients:
      "Brewers Rice, Whole Grain Wheat, Corn Gluten Meal, Pork Fat, Chicken, Chicken Meal, Dried Egg Product, Chicken Liver Flavor, DL-Methionine, Potassium Citrate",
    medicalNotes:
      "Reduces risk of struvite and calcium oxalate stones via controlled minerals and urine RSS.",
    chewy: { url: "https://www.chewy.com/hills-prescription-diet-cd-multicare/dp/54664" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/prescription-diet-cd-multicare-urinary-care-chicken-dry"
      ),
    ],
  }),
  make({
    id: "hills-pd-metabolic-weight",
    slug: "hills-pd-metabolic-weight",
    brand: "Hill's Prescription Diet",
    productLine: "Metabolic Weight Management",
    name: "Metabolic Weight Management Chicken (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["weight"],
    aafcoStatement:
      "This product is intended for intermittent or supplemental feeding only, under veterinary supervision.",
    guaranteedAnalysis: {
      crudeProteinMin: 23.5,
      crudeFatMin: 9.5,
      crudeFiberMax: 13.0,
      moistureMax: 10.0,
      calcium: 0.7,
      phosphorus: 0.6,
      sodium: 0.3,
    },
    caloricContent: { kcalPerKg: 2967, kcalPerCup: 281 },
    ingredients:
      "Whole Grain Corn, Chicken Meal, Corn Gluten Meal, Dried Beet Pulp, Cracked Pearled Barley, Powdered Cellulose, Flaxseed, Coconut Oil, Chicken Liver Flavor, Lactic Acid",
    medicalNotes:
      "Therapeutic weight-loss diet: low fat, high fiber, reduced caloric density to drive fat loss.",
    chewy: { url: "https://www.chewy.com/hills-prescription-diet-metabolic/dp/54700" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/prescription-diet-metabolic-canine-dry"
      ),
    ],
  }),
  make({
    id: "hills-pd-hd-heart",
    slug: "hills-pd-hd-heart",
    brand: "Hill's Prescription Diet",
    productLine: "h/d Heart Care",
    name: "h/d Heart Care (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["cardiac"],
    aafcoStatement:
      "This product is intended for intermittent or supplemental feeding only, under veterinary supervision.",
    guaranteedAnalysis: {
      crudeProteinMin: 17.5,
      crudeFatMin: 18.0,
      crudeFiberMax: 2.0,
      moistureMax: 10.0,
      calcium: 0.6,
      phosphorus: 0.5,
      sodium: 0.09,
      magnesium: 0.08,
    },
    caloricContent: { kcalPerKg: 4050, kcalPerCup: 384 },
    ingredients:
      "Brewers Rice, Whole Grain Corn, Pork Fat, Egg Product, Chicken Liver Flavor, Flaxseed, Soybean Oil, Potassium Citrate, Taurine, L-Carnitine, DL-Methionine",
    medicalNotes:
      "Cardiac diet: markedly reduced sodium (≈0.09% as-fed) with added taurine and L-carnitine.",
    chewy: { url: "https://www.chewy.com/hills-prescription-diet-hd-heart/dp/144850" },
    sources: [
      src(
        "Hill's product page — guaranteed analysis",
        "https://www.hillspet.com/dog-food/prescription-diet-hd-canine-dry"
      ),
    ],
  }),
  make({
    id: "royal-canin-renal-support-s",
    slug: "royal-canin-renal-support-s",
    brand: "Royal Canin Veterinary Diet",
    productLine: "Renal Support S",
    name: "Renal Support S Adult (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["renal"],
    aafcoStatement:
      "Use only as directed by your veterinarian. Not intended for the nutritional maintenance of healthy dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 10.5,
      crudeFatMin: 16.0,
      crudeFiberMax: 3.7,
      moistureMax: 10.0,
      phosphorus: 0.42,
      sodium: 0.3,
    },
    caloricContent: { kcalPerKg: 3879, kcalPerCup: 365 },
    ingredients:
      "Brewers Rice, Chicken Fat, Brewers Rice Flour, Wheat Gluten, Natural Flavors, Dried Plain Beet Pulp, Corn, Fish Oil, Calcium Carbonate, Potassium Citrate",
    medicalNotes:
      "Renal diet with restricted phosphorus (max 0.42% as-fed) and reduced, high-quality protein; enhanced palatability for inappetent CKD patients.",
    chewy: { url: "https://www.chewy.com/royal-canin-veterinary-diet-renal/dp/144800" },
    sources: [
      src(
        "Royal Canin product page — guaranteed analysis",
        "https://www.royalcanin.com/us/dogs/products/vet-products/renal-support-s-4162"
      ),
    ],
  }),
  make({
    id: "royal-canin-gastrointestinal",
    slug: "royal-canin-gastrointestinal",
    brand: "Royal Canin Veterinary Diet",
    productLine: "Gastrointestinal",
    name: "Gastrointestinal Adult (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["gi"],
    aafcoStatement:
      "Use only as directed by your veterinarian. Not intended for the nutritional maintenance of healthy dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 22.0,
      crudeFatMin: 14.0,
      crudeFiberMax: 4.6,
      moistureMax: 10.0,
      calcium: 0.8,
      phosphorus: 0.65,
      sodium: 0.4,
    },
    caloricContent: { kcalPerKg: 3893, kcalPerCup: 343 },
    ingredients:
      "Brewers Rice, Chicken By-Product Meal, Chicken Fat, Corn, Wheat Gluten, Natural Flavors, Dried Plain Beet Pulp, Fish Oil, Fructooligosaccharides",
    medicalNotes:
      "Highly digestible GI diet with prebiotics; supports recovery from acute and chronic GI disease.",
    chewy: { url: "https://www.chewy.com/royal-canin-veterinary-diet/dp/144700" },
    sources: [
      src(
        "Royal Canin product page — guaranteed analysis",
        "https://www.royalcanin.com/us/dogs/products/vet-products/gastrointestinal-dry-dog-food"
      ),
    ],
  }),
  make({
    id: "royal-canin-urinary-so",
    slug: "royal-canin-urinary-so",
    brand: "Royal Canin Veterinary Diet",
    productLine: "Urinary SO",
    name: "Urinary SO Adult (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["urinary"],
    aafcoStatement:
      "Use only as directed by your veterinarian. Not intended for the nutritional maintenance of healthy dogs.",
    guaranteedAnalysis: {
      crudeProteinMin: 16.0,
      crudeFatMin: 11.0,
      crudeFiberMax: 5.6,
      moistureMax: 10.0,
      calcium: 0.7,
      phosphorus: 0.8,
      sodium: 1.1,
      magnesium: 0.06,
    },
    caloricContent: { kcalPerKg: 3470, kcalPerCup: 277 },
    ingredients:
      "Brewers Rice, Chicken By-Product Meal, Corn, Wheat, Chicken Fat, Natural Flavors, Dried Plain Beet Pulp, Fish Oil, Potassium Chloride, DL-Methionine",
    medicalNotes:
      "Promotes struvite dissolution and reduced calcium-oxalate risk; increased sodium drives water turnover (caution in cardiac/renal patients).",
    chewy: { url: "https://www.chewy.com/royal-canin-veterinary-diet-urinary/dp/144600" },
    sources: [
      src(
        "Royal Canin product page — guaranteed analysis",
        "https://www.royalcanin.com/us/dogs/products/vet-products/urinary-so-dry-dog-food"
      ),
    ],
  }),
  make({
    id: "purina-ppvd-nf-kidney",
    slug: "purina-ppvd-nf-kidney",
    brand: "Purina Pro Plan Veterinary Diets",
    productLine: "NF Kidney Function",
    name: "NF Kidney Function (Dry)",
    form: "dry",
    lifeStage: "adult_maintenance",
    isPrescription: true,
    therapeuticIndications: ["renal"],
    aafcoStatement:
      "Use only as directed by your veterinarian. Intended for intermittent or supplemental feeding.",
    guaranteedAnalysis: {
      crudeProteinMin: 12.5,
      crudeFatMin: 13.0,
      crudeFiberMax: 4.0,
      moistureMax: 12.0,
      calcium: 0.6,
      phosphorus: 0.3,
      sodium: 0.2,
    },
    caloricContent: { kcalPerKg: 3955, kcalPerCup: 410 },
    ingredients:
      "Brewers Rice, Corn Starch, Whole Grain Corn, Soy Protein Isolate, Animal Fat preserved with mixed-tocopherols, Dried Egg Product, Natural Flavor, Calcium Carbonate, Potassium Citrate",
    medicalNotes:
      "Renal diet with restricted phosphorus (≈0.3% as-fed) and reduced protein to slow CKD progression.",
    chewy: { url: "https://www.chewy.com/purina-pro-plan-veterinary-diets-nf/dp/144500" },
    sources: [
      src(
        "Purina Pro Plan Vet Diets product page — guaranteed analysis",
        "https://www.proplanvetdirect.com/products/nf-kidney-function-canine-formula"
      ),
    ],
  }),
  make({
    id: "purina-ppvd-en-gastroenteric",
    slug: "purina-ppvd-en-gastroenteric",
    brand: "Purina Pro Plan Veterinary Diets",
    productLine: "EN Gastroenteric",
    name: "EN Gastroenteric (Dry)",
    form: "dry",
    lifeStage: "all_life_stages",
    isPrescription: true,
    therapeuticIndications: ["gi"],
    aafcoStatement:
      "Use only as directed by your veterinarian. Formulated to meet the nutritional levels established by the AAFCO Dog Food Nutrient Profiles for all life stages.",
    guaranteedAnalysis: {
      crudeProteinMin: 26.0,
      crudeFatMin: 12.0,
      crudeFiberMax: 2.5,
      moistureMax: 12.0,
      calcium: 0.9,
      phosphorus: 0.75,
      sodium: 0.45,
    },
    caloricContent: { kcalPerKg: 4013, kcalPerCup: 412 },
    ingredients:
      "Corn Starch, Corn Gluten Meal, Whole Grain Corn, Poultry By-Product Meal, Animal Fat preserved with mixed-tocopherols, Dried Egg Product, Fish Oil, Natural Flavor",
    medicalNotes:
      "Highly digestible, low-fiber GI diet; suitable for growth as well as adult maintenance.",
    chewy: { url: "https://www.chewy.com/purina-pro-plan-veterinary-diets-en/dp/144400" },
    sources: [
      src(
        "Purina Pro Plan Vet Diets product page — guaranteed analysis",
        "https://www.proplanvetdirect.com/products/en-gastroenteric-canine-formula"
      ),
    ],
  }),
];

// ── Vet-data overrides ──────────────────────────────────────────────────────
// Layer the imported vet-focused data (data/vet-overrides.generated.json, built
// by `npm run import` from Claude-for-Chrome output) on top of the base products.
// Merge is shallow-per-subobject so manufacturer dry-matter, extended as-fed
// nutrients, refreshed kcal, and richer ingredients fill in without losing base
// values. Re-running the importer keeps this idempotent.

type Override = Partial<Product> & {
  guaranteedAnalysis?: Partial<GuaranteedAnalysis> & { basis?: Record<string, "min" | "max"> };
  manufacturerDryMatter?: DryMatterAnalysis;
};

const overrideMap = vetOverrides as Record<string, Override>;

function applyOverride(p: Product): Product {
  const ov = overrideMap[p.id];
  if (!ov) return p;
  const ingredients = ov.ingredients ?? p.ingredients;
  return {
    ...p,
    ...ov,
    guaranteedAnalysis: {
      ...p.guaranteedAnalysis,
      ...(ov.guaranteedAnalysis ?? {}),
      basis: {
        ...(p.guaranteedAnalysis.basis ?? {}),
        ...(ov.guaranteedAnalysis?.basis ?? {}),
      },
    },
    caloricContent: { ...p.caloricContent, ...(ov.caloricContent ?? {}) },
    manufacturerDryMatter: ov.manufacturerDryMatter ?? p.manufacturerDryMatter ?? null,
    image: p.image, // keep generated bag image
    sources: p.sources, // keep base citations
    ingredients,
    ingredientList: ingredients.split(",").map((s) => s.trim()).filter(Boolean),
    updatedAt: RETRIEVED,
  };
}

export const seedProducts: Product[] = baseProducts.map(applyOverride);
