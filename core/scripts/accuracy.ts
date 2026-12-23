// How often swatch colour alone finds the right shade. Run: npm run accuracy
//
// Test: the same shade code in two products from one brand should match. Codes are hidden from
// the matcher, so it only has colour. Brands don't always keep a code identical, so this is rough.
import { catalogue } from "../src/catalogue.ts";
import { createCatalogue, findMatches, type Fit, type Shade } from "../src/index.ts";

const MIN_TARGET_SHADES = 15;
const MIN_SHARED_CODES = 8;
const MIN_CASES_PER_BRAND = 16;
const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;

/** Finds `answer` in its product from the worn shades. Returns its position, or 99 if not in the top 5. */
type Rank = (worn: Shade[], answer: Shade) => number;

function brandCases(shades: Shade[]) {
  const byProduct = Map.groupBy(shades, (s) => s.product.id);
  const codes = new Map([...byProduct].map(([id, list]) => [id, new Map(list.flatMap((s) => (s.code ? [[s.code.toUpperCase(), s] as const] : [])))]));
  const cases: { sources: Shade[]; answer: Shade; targetSize: number }[] = [];
  for (const [targetId, target] of byProduct) {
    if (target.length < MIN_TARGET_SHADES) continue;
    const others = [...codes].filter(([id, list]) => id !== targetId && [...list.keys()].filter((c) => codes.get(targetId)!.has(c)).length >= MIN_SHARED_CODES);
    for (const [code, answer] of codes.get(targetId)!) {
      const sources = others.flatMap(([, list]) => list.get(code) ?? []);
      if (sources.length) cases.push({ sources, answer, targetSize: target.length });
    }
  }
  return cases;
}

const rows: Record<string, number[][]> = {};
const add = (label: string, ranks: number[]) => {
  (rows[label] ??= []).push([1, 3, 5].map((n) => mean(ranks.map((r) => (r < n ? 1 : 0)))));
};

for (const [, shades] of Map.groupBy(catalogue.shades, (s) => s.product.brand)) {
  const cases = brandCases(shades);
  if (cases.length < MIN_CASES_PER_BRAND) continue;

  const ids = new Set(shades.map((s) => s.product.id));
  const hidden = createCatalogue({
    ...catalogue.data,
    products: catalogue.data.products
      .filter((p) => ids.has(p.id))
      .map((p) => ({ ...p, shades: p.shades.map((s) => ({ ...s, code: null })) })),
  });
  const rank: Rank = (worn, answer) => {
    const found = findMatches(hidden, {
      worn: worn.map((s) => ({ shadeId: s.id, fit: "great" as Fit })),
      productId: answer.product.id,
    }).findIndex((m) => m.shade.id === answer.id);
    return found < 0 ? 99 : found;
  };

  add("1 shade worn", cases.flatMap((c) => c.sources.map((s) => rank([s], c.answer))));
  add("Random guess", cases.flatMap((c) => c.sources.flatMap(() => Array.from({ length: c.targetSize }, (_, i) => i))));

  // Same cases for 1, 2 and 3 shades, so the only difference is how many were entered.
  const rich = cases.filter((c) => c.sources.length >= 3);
  if (rich.length < MIN_CASES_PER_BRAND) continue;
  add("Subset: 1 shade worn", rich.flatMap((c) => c.sources.slice(0, 3).map((s) => rank([s], c.answer))));
  add("Subset: 2 shades worn", rich.flatMap((c) => [[0, 1], [0, 2], [1, 2]].map((pair) => rank(pair.map((i) => c.sources[i]!), c.answer))));
  add("Subset: 3 shades worn", rich.map((c) => rank(c.sources.slice(0, 3), c.answer)));
}

const percent = (value: number) => `${Math.round(value * 100)}%`;
console.table(
  Object.fromEntries(
    Object.entries(rows).map(([label, brands]) => [
      label,
      { brands: brands.length, "top 1": percent(mean(brands.map((b) => b[0]!))), "top 3": percent(mean(brands.map((b) => b[1]!))), "top 5": percent(mean(brands.map((b) => b[2]!))) },
    ]),
  ),
);
