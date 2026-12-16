import assert from "node:assert/strict";
import { test } from "node:test";
import { stripProgress } from "./photo-strip.ts";

test("stripProgress goes from 0 at the first photo to 1 at the last", () => {
  assert.equal(stripProgress(0, 1042, 342), 0);
  assert.equal(stripProgress(350, 1042, 342), 0.5);
  assert.equal(stripProgress(700, 1042, 342), 1);
});

test("stripProgress stays between 0 and 1 when the strip overscrolls", () => {
  assert.equal(stripProgress(-20, 1042, 342), 0);
  assert.equal(stripProgress(720, 1042, 342), 1);
});

test("stripProgress is 0 for a strip that doesn't scroll", () => {
  assert.equal(stripProgress(0, 342, 342), 0);
});
