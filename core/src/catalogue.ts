// Kept out of index.ts because it is large: load it with import("@khuelay/core/catalogue").
import data from "../data/catalogue.json" with { type: "json" };
import { createCatalogue } from "./shades.ts";
import type { CatalogueData } from "./types.ts";

export const catalogue = createCatalogue(data as CatalogueData);
