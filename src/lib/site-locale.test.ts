import assert from "node:assert/strict";
import { test } from "node:test";
import { siteLocale } from "./site-locale.ts";

test("siteLocale keeps a tag the build can format in", () => {
  assert.equal(siteLocale("en-US"), "en-US");
  assert.equal(siteLocale("es"), "es");
  assert.equal(siteLocale("es-419"), "es-419");
});

test("siteLocale stops the build on a malformed or unsupported tag", () => {
  assert.throws(() => siteLocale("en_US"), /src\/site\.config\.ts/);
  assert.throws(() => siteLocale(""), /src\/site\.config\.ts/);
  assert.throws(() => siteLocale("xx"), /src\/site\.config\.ts/);
});
