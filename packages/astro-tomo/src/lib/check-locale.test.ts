import assert from "node:assert/strict";
import { test } from "node:test";
import { checkLocale } from "./check-locale.ts";

test("checkLocale keeps a tag the build can format in", () => {
  assert.equal(checkLocale("en-US"), "en-US");
  assert.equal(checkLocale("es"), "es");
  assert.equal(checkLocale("es-419"), "es-419");
});

test("checkLocale stops the build on a malformed or unsupported tag", () => {
  assert.throws(() => checkLocale("en_US"), /astro-tomo's options/);
  assert.throws(() => checkLocale(""), /astro-tomo's options/);
  assert.throws(() => checkLocale("xx"), /astro-tomo's options/);
});
