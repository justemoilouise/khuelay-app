import { expect, test } from "vitest";
import { confidentShare, createCatalogue, findMatches, type PairTotals } from "../src/index.ts";

const product = (id: string, brand: string, shades: [string, string | null, string][]) => ({
  id,
  brand,
  name: id,
  type: "foundation" as const,
  sourceId: "test",
  shades: shades.map(([shadeId, code, hex]) => ({ id: shadeId, code, name: shadeId, hex, undertone: null })),
});

const catalogue = createCatalogue({
  version: 1,
  sources: [],
  products: [
    product("mac/fluid", "MAC", [["nc20", "NC20", "#e0b48c"], ["nc25", "NC25", "#d8a87c"]]),
    product("mac/powder", "MAC", [["nc20", "NC20", "#f4dcc0"], ["nc30", "NC30", "#e0b48d"]]),
    product("other/base", "Other", [
      ["a", null, "#f0d0b0"],
      ["b", null, "#e0b48e"],
      ["c", null, "#c89468"],
      ["d", null, "#a87448"],
    ]),
  ],
});
const nc20 = { shadeId: "mac/fluid/nc20", fit: "great" as const };
const totals = (to: string, matched: number, tooDark = 0): PairTotals => ({
  from: "mac/fluid/nc20", to, matched, tooDark, tooLight: 0, tooWarm: 0, tooCool: 0,
});
const ids = (matches: ReturnType<typeof findMatches>) => matches.map((m) => m.shade.id);

test("returns nothing without a known shade", () => {
  expect(findMatches(catalogue, { worn: [] })).toEqual([]);
  expect(findMatches(catalogue, { worn: [{ shadeId: "gone", fit: "great" }] })).toEqual([]);
});

test("falls back to swatch colour, labelled as an estimate", () => {
  const matches = findMatches(catalogue, { worn: [nc20], productId: "other/base" });
  expect(ids(matches)[0]).toBe("other/base/b");
  expect(matches[0]?.evidence).toEqual({ kind: "estimate" });
});

test("prefers the same code in the same brand over a closer swatch", () => {
  const [first] = findMatches(catalogue, { worn: [nc20], productId: "mac/powder" });
  expect(first?.shade.id).toBe("mac/powder/nc20");
  expect(first?.evidence).toEqual({ kind: "same-code", code: "NC20" });
});

test("ranks by ratings, and a few perfect ratings don't win", () => {
  const matches = findMatches(catalogue, {
    worn: [nc20],
    productId: "other/base",
    totals: [totals("other/base/c", 40, 10), totals("other/base/a", 12, 8), totals("other/base/d", 2)],
  });
  expect(ids(matches)).toEqual(["other/base/c", "other/base/a", "other/base/b", "other/base/d"]);
  expect(matches[0]?.evidence).toEqual({ kind: "rated", matched: 40, total: 50 });
  expect(matches[3]?.evidence.kind).toBe("estimate");
  expect(confidentShare(40, 50)).toBeGreaterThan(confidentShare(2, 2));
});

test("drops shades most people said were wrong", () => {
  const matches = findMatches(catalogue, { worn: [nc20], productId: "other/base", totals: [totals("other/base/b", 1, 9)] });
  expect(ids(matches)).not.toContain("other/base/b");
});

test("ignores ratings when the shade worn didn't suit them", () => {
  const matches = findMatches(catalogue, {
    worn: [{ ...nc20, fit: "dark" }], productId: "other/base", totals: [totals("other/base/d", 50)],
  });
  expect(matches.every((m) => m.evidence.kind === "estimate")).toBe(true);
});

test("looks lighter when the shade worn was too dark, and darker when too light", () => {
  const lightness = (fit: "light" | "dark") =>
    findMatches(catalogue, { worn: [{ ...nc20, fit }], productId: "other/base" });
  const gap = (matches: ReturnType<typeof findMatches>, id: string) => matches.find((m) => m.shade.id === id)!.distance;
  expect(gap(lightness("dark"), "other/base/a")).toBeLessThan(gap(lightness("light"), "other/base/a"));
  expect(gap(lightness("light"), "other/base/c")).toBeLessThan(gap(lightness("dark"), "other/base/c"));
});

test("without a target product, shows each other product once", () => {
  const matches = findMatches(catalogue, { worn: [nc20] });
  expect(matches.map((m) => m.shade.product.id).sort()).toEqual(["mac/powder", "other/base"]);
});
