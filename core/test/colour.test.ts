import { expect, test } from "vitest";
import { deltaE, hexToLab } from "../src/index.ts";

// Reference pairs from Sharma, Wu and Dalal (2005), the standard CIEDE2000 test data.
test.each([
  [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
  [[50, 0, 0], [50, -1, 2], 2.3669],
  [[50, 2.49, -0.001], [50, -2.49, 0.0009], 7.1792],
  [[50, 2.5, 0], [73, 25, -18], 27.1492],
  [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
  [[2.0776, 0.0795, -1.135], [0.9033, -0.0636, -0.5514], 0.9082],
])("CIEDE2000 of %j and %j is %d", (p, q, expected) => {
  const lab = ([L, a, b]: number[]) => ({ L: L!, a: a!, b: b! });
  expect(deltaE(lab(p), lab(q))).toBeCloseTo(expected, 4);
  expect(deltaE(lab(q), lab(p))).toBeCloseTo(expected, 4);
});

test("converts hex to CIELAB", () => {
  expect(hexToLab("#ffffff").L).toBeCloseTo(100, 1);
  expect(hexToLab("#000000").L).toBeCloseTo(0, 1);
  expect(() => hexToLab("NA")).toThrow();
});
