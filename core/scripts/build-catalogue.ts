// Builds data/catalogue.json from The Pudding's 2021 foundation data. Run: npm run catalogue
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import type { CatalogueData, ProductRecord } from "../src/types.ts";
import { parseCsv } from "./csv.ts";
import { parseUndertone } from "./undertone.ts";

// Pinned to one commit and checksum, so shade IDs can't shift underneath saved profiles.
const COMMIT = "b82e60f0f135f65255602dce5dbc655167ffc117";
const SHA256 = "2b2d72010426010c0d460a42b613ec83ce5e70f535fffe751849f05bd4fb87e5";
const URL_RAW = `https://raw.githubusercontent.com/the-pudding/data/${COMMIT}/foundation-names/allShades.csv`;
const RAW = new URL("../data/raw/pudding-2021.csv", import.meta.url);
const OUT = new URL("../data/catalogue.json", import.meta.url);

async function loadCsv(): Promise<string> {
  let bytes = await readFile(RAW).catch(() => null);
  if (!bytes) {
    const response = await fetch(URL_RAW, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`Download failed: ${response.status}`);
    bytes = Buffer.from(await response.arrayBuffer());
  }
  const hash = createHash("sha256").update(bytes).digest("hex");
  if (hash !== SHA256) throw new Error(`Unexpected dataset contents (sha256 ${hash})`);
  await mkdir(new URL(".", RAW), { recursive: true });
  await writeFile(RAW, bytes);
  return bytes.toString("utf8");
}

const slug = (text: string) =>
  text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/['’™®]/g, "")
    .replace(/\+/g, " plus ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const orNull = (text: string | undefined) => (!text || text === "NA" ? null : text.trim());

const products = new Map<string, ProductRecord>();
let merged = 0;

for (const row of parseCsv(await loadCsv())) {
  const { brand = "", product: name = "", description = "" } = row;
  const productId = `${slug(brand)}/${slug(name)}`;
  let product = products.get(productId);
  if (!product) {
    product = { id: productId, brand, name, type: "foundation", sourceId: "pudding-2021", shades: [] };
    products.set(productId, product);
  }
  if (product.brand !== brand || product.name !== name) throw new Error(`Two products share the ID ${productId}`);

  const code = orNull(row.specific);
  const shadeName = orNull(row.name);
  const id = slug([code, shadeName].filter(Boolean).join(" "));
  if (!id) throw new Error(`Shade without a label in ${productId}`);
  const existing = product.shades.find((shade) => shade.id === id);
  if (existing) {
    // The shops listed some shades twice. People couldn't tell them apart, so keep the first.
    if (existing.code !== code || existing.name !== shadeName) throw new Error(`Two shades share the ID ${productId}/${id}`);
    merged++;
    continue;
  }
  // The shop's description is only read for its undertone. Its text isn't stored.
  product.shades.push({
    id,
    code,
    name: shadeName,
    hex: (row.hex ?? "").toLowerCase(),
    undertone: parseUndertone(brand, code, description),
  });
}

const data: CatalogueData = {
  version: 1,
  sources: [
    {
      id: "pudding-2021",
      name: "The Pudding, The Naked Truth (2021)",
      url: `https://github.com/the-pudding/data/tree/${COMMIT}/foundation-names`,
      licence: "MIT, copyright (c) 2019 The Pudding",
      collectedOn: "2021-01",
      notes: "Collected from the US websites of Sephora and Ulta. Prototype use only until their rights are checked.",
    },
  ],
  products: [...products.values()].sort((a, b) => (a.id < b.id ? -1 : 1)),
};

// One product per line keeps the file small but still readable in diffs.
const { products: list, ...head } = data;
const body = list.map((product) => JSON.stringify(product)).join(",\n");
await writeFile(OUT, `${JSON.stringify(head).slice(0, -1)},"products":[\n${body}\n]}\n`);

const shades = list.flatMap((product) => product.shades);
console.log(
  `${shades.length} shades, ${list.length} products, ${new Set(list.map((p) => p.brand)).size} brands. ` +
    `${merged} duplicates merged, ${shades.filter((s) => s.undertone).length} with an undertone.`,
);
