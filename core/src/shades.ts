import type { CatalogueData, Product, Shade } from "./types.ts";

/** Lookup over the catalogue. Build it once and reuse it. */
export interface Catalogue {
  data: CatalogueData;
  products: Product[];
  shades: Shade[];
  shadeById: Map<string, Shade>;
}

export function createCatalogue(data: CatalogueData): Catalogue {
  const products: Product[] = [];
  const shades: Shade[] = [];
  for (const { shades: records, ...product } of data.products) {
    products.push(product);
    for (const record of records) shades.push({ ...record, id: `${product.id}/${record.id}`, product });
  }
  return { data, products, shades, shadeById: new Map(shades.map((s) => [s.id, s])) };
}

export const shadeLabel = (shade: Pick<Shade, "code" | "name">) =>
  [shade.code, shade.name].filter(Boolean).join(" ");
