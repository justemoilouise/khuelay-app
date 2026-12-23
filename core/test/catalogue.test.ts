import { expect, test } from "vitest";
import { catalogue } from "../src/catalogue.ts";
import { parseCsv } from "../scripts/csv.ts";
import { parseUndertone } from "../scripts/undertone.ts";

test("every shade has a unique ID, a label, a valid colour and a known source", () => {
  expect(catalogue.shades.length).toBe(6750);
  expect(catalogue.shadeById.size).toBe(catalogue.shades.length);
  const sources = new Set(catalogue.data.sources.map((source) => source.id));
  for (const shade of catalogue.shades) {
    expect(shade.code || shade.name, shade.id).toBeTruthy();
    expect(shade.hex, shade.id).toMatch(/^#[0-9a-f]{6}$/);
    expect(sources.has(shade.product.sourceId), shade.id).toBe(true);
  }
});

// Saved profiles depend on these. If this fails, IDs have changed.
test("known shade IDs stay the same", () => {
  for (const id of [
    "mac/studio-fix-fluid-spf-15-foundation/nc20",
    "fenty-beauty-by-rihanna/pro-filtr-soft-matte-longwear-foundation/185",
    "estee-lauder/double-wear-stay-in-place-makeup/1n0-porcelain",
  ]) {
    expect(catalogue.shadeById.has(id), id).toBe(true);
  }
});

test.each([
  ["Dermablend", "65W", "tan skin with warm undertones", "warm"],
  ["Clinique", "WN 38", "very fair, warm-neutral undertones", "neutral"],
  ["bareMinerals", "24.5", "dark cool skin with red undertones", "cool"],
  ["MAC", "NC17", "neutral beige with golden undertone for light skin", "warm"],
  ["MAC", "NC20", "", "warm"],
  ["MAC", "NW20", "", "cool"],
  ["Lancôme", "010C", "", "cool"],
  ["Estée Lauder", "1N1", "", "neutral"],
  ["Fenty", "185", "", null],
  ["Maybelline", null, "Cashew", null],
])("undertone of %s %s (%s) is %s", (brand, code, description, expected) => {
  expect(parseUndertone(brand, code, description)).toBe(expected);
});

test("parses quoted CSV fields", () => {
  expect(parseCsv('a,b\n"x, ""y""",2\n')).toEqual([{ a: 'x, "y"', b: "2" }]);
});
