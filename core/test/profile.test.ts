import { expect, test } from "vitest";
import { emptyProfile, parseProfile } from "../src/index.ts";

test("keeps valid entries and drops the rest", () => {
  const good = { shadeId: "mac/fluid/nc20", fit: "great" };
  expect(parseProfile({ version: 1, worn: [good, null, { shadeId: 4, fit: "great" }, { shadeId: "x", fit: "toString" }] }))
    .toEqual({ version: 1, worn: [good] });
});

test.each([null, "text", {}, { version: 99, worn: [] }])("starts fresh from %j", (value) => {
  expect(parseProfile(value)).toEqual(emptyProfile());
});
