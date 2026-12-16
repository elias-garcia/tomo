import assert from "node:assert/strict";
import { test } from "node:test";
import { siteAddress } from "./site-address.ts";

test("siteAddress keeps an https origin", () => {
  assert.equal(siteAddress("https://example.com"), "https://example.com");
  assert.equal(siteAddress("https://example.com/"), "https://example.com");
  assert.equal(
    siteAddress("https://example.com:8443"),
    "https://example.com:8443",
  );
});

test("siteAddress rejects a path, a query or a fragment", () => {
  assert.throws(
    () => siteAddress("https://example.com/blog"),
    /astro\.config\.ts/,
  );
  assert.throws(
    () => siteAddress("https://example.com/?a=1"),
    /astro\.config\.ts/,
  );
  assert.throws(
    () => siteAddress("https://example.com/#top"),
    /astro\.config\.ts/,
  );
});

test("siteAddress rejects credentials", () => {
  assert.throws(
    () => siteAddress("https://user:pass@example.com"),
    /astro\.config\.ts/,
  );
});

test("siteAddress rejects an address that isn't https or doesn't parse", () => {
  assert.throws(() => siteAddress("http://example.com"), /astro\.config\.ts/);
  assert.throws(() => siteAddress("example.com"), /astro\.config\.ts/);
});

test("siteAddress rejects a site without an address", () => {
  assert.throws(() => siteAddress(undefined), /astro\.config\.ts/);
});
