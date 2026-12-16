import assert from "node:assert/strict";
import { test } from "node:test";
import { pagePattern } from "./page-pattern.ts";

test("pagePattern gives a page the address its file has", () => {
  assert.equal(pagePattern(["index.astro"]), "/");
  assert.equal(pagePattern(["404.astro"]), "/404");
  assert.equal(pagePattern(["[icon].png.ts"]), "/[icon].png");
  assert.equal(
    pagePattern([".well-known", "security.txt.ts"]),
    "/.well-known/security.txt",
  );
  assert.equal(
    pagePattern(["writing", "[...index].astro"]),
    "/writing/[...index]",
  );
  assert.equal(pagePattern(["writing", "[slug].md.ts"]), "/writing/[slug].md");
});

test("pagePattern drops an index file's name, not a name that ends in index", () => {
  assert.equal(pagePattern(["writing", "index.astro"]), "/writing");
  assert.equal(pagePattern(["reindex.astro"]), "/reindex");
});

test("pagePattern leaves out files that aren't pages", () => {
  assert.equal(pagePattern(["writing"]), undefined);
  assert.equal(pagePattern(["notes.md"]), undefined);
});
