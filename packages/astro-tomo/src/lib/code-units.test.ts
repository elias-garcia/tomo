import assert from "node:assert/strict";
import { test } from "node:test";
import { compareCodeUnits } from "./code-units.ts";

test("compareCodeUnits sorts the same in every language", () => {
  assert.deepEqual(["z", "aa", "Z"].sort(compareCodeUnits), ["Z", "aa", "z"]);
  assert.ok(compareCodeUnits("2024-01", "2024") > 0);
});
