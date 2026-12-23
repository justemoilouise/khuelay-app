export type Undertone = "cool" | "neutral" | "warm" | "olive";
export type ProductType = "foundation" | "concealer";

/** Where shade data came from. Kept so anything can be traced or removed later. */
export interface Source {
  id: string;
  name: string;
  url: string;
  licence: string;
  collectedOn: string;
  notes?: string;
}

/** One shade as stored in catalogue.json, nested under its product. */
export interface ShadeRecord {
  /** Unique within the product. Never rename or reuse: saved profiles and rating totals point to it. */
  id: string;
  code: string | null;
  name: string | null;
  /** Swatch colour from a web page. An estimate, not the real product colour. */
  hex: string;
  undertone: Undertone | null;
}

export interface ProductRecord {
  id: string;
  brand: string;
  name: string;
  type: ProductType;
  sourceId: string;
  shades: ShadeRecord[];
}

export interface CatalogueData {
  version: number;
  sources: Source[];
  products: ProductRecord[];
}

export type Product = Omit<ProductRecord, "shades">;

/** A shade with its product attached and a full ID, e.g. "mac/studio-fix-fluid/nc20". */
export interface Shade extends ShadeRecord {
  product: Product;
}

/** How well a shade the person has worn matched them. "light" means it was a bit too light. */
export type Fit = "great" | "light" | "dark" | "warm" | "cool";

export interface WornShade {
  shadeId: string;
  fit: Fit;
}

/** Anonymous totals for one pair: people suited by `from` who rated `to`. */
export interface PairTotals {
  from: string;
  to: string;
  matched: number;
  tooLight: number;
  tooDark: number;
  tooWarm: number;
  tooCool: number;
}
