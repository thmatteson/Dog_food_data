// Server-side data access. Reads from Firestore when configured, otherwise falls
// back to the local seed dataset so the app is fully runnable with no backend.
//
// The dataset is small, so filtering is done in-memory — this keeps behavior
// identical across Firestore and seed modes and avoids composite-index setup.

import { getAdminDb } from "./firebaseAdmin";
import { seedProducts } from "../../data/seed-products";
import type {
  Form,
  LifeStage,
  Product,
  TherapeuticIndication,
} from "./types";

const COLLECTION = "products";

export interface ProductFilters {
  q?: string;
  brand?: string;
  form?: Form;
  lifeStage?: LifeStage;
  prescription?: boolean;
  indication?: TherapeuticIndication;
}

/** Source of truth for reads. Firestore if available, else the seed file. */
export async function getAllProducts(): Promise<Product[]> {
  const db = getAdminDb();
  if (db) {
    try {
      const snap = await db.collection(COLLECTION).get();
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as Product);
      }
    } catch (err) {
      console.warn("[queries] Firestore read failed, using seed data:", err);
    }
  }
  return seedProducts;
}

export async function getProduct(idOrSlug: string): Promise<Product | null> {
  const all = await getAllProducts();
  return all.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ?? null;
}

export function applyFilters(products: Product[], f: ProductFilters): Product[] {
  const q = f.q?.trim().toLowerCase();
  return products.filter((p) => {
    if (q) {
      const hay = `${p.brand} ${p.productLine} ${p.name} ${p.ingredients}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (f.brand && p.brand !== f.brand) return false;
    if (f.form && p.form !== f.form) return false;
    if (f.lifeStage && p.lifeStage !== f.lifeStage) return false;
    if (f.prescription != null && p.isPrescription !== f.prescription) return false;
    if (f.indication && !p.therapeuticIndications.includes(f.indication)) return false;
    return true;
  });
}

export async function getFilteredProducts(
  f: ProductFilters
): Promise<Product[]> {
  return applyFilters(await getAllProducts(), f);
}

export interface Facets {
  brands: string[];
  indications: TherapeuticIndication[];
}

/** Distinct values for populating filter controls. */
export async function getFacets(): Promise<Facets> {
  const all = await getAllProducts();
  const brands = [...new Set(all.map((p) => p.brand))].sort();
  const indications = [
    ...new Set(all.flatMap((p) => p.therapeuticIndications)),
  ].sort() as TherapeuticIndication[];
  return { brands, indications };
}
