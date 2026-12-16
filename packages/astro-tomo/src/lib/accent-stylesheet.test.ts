import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { accentValues } from "./accent.ts";
import { accentCss, accentStylesheet } from "./accent-stylesheet.ts";
import { colourIn, darkRoot, darkStart, themeBlocks } from "./tokens.ts";

const values = accentValues("indigo", { bg: "#ffffff", surface: "#fafafa" });
const css = accentCss("indigo", values);
const blocks = themeBlocks(css, "the accent");

test("accentCss writes every token's value in its theme's block", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const { token, hex } of values[theme]) {
      assert.equal(colourIn(blocks[theme], theme, token, "the accent"), hex);
    }
  }
});

test("accentCss uses tokens.css's selectors and names each shade", () => {
  assert.match(css, /^:root \{$/m);
  assert.ok(css.includes(`\n${darkStart} {\n  ${darkRoot} {\n`));
  assert.match(css, /--accent: #[0-9a-f]{6}; \/\* indigo-\d+ \*\//);
});

test("accentStylesheet takes the accent's steps against tokens.css's colours", async () => {
  const tokens = await readFile(
    new URL("../styles/tokens.css", import.meta.url),
    "utf8",
  );
  assert.equal(accentStylesheet("indigo", tokens), css);
});

test("accentStylesheet stops the build on a name that isn't a palette", () => {
  assert.throws(
    () =>
      accentStylesheet(
        "zinc",
        ":root {}\n@media (prefers-color-scheme: dark) {}",
      ),
    /Set `accent` in astro-tomo's options/,
  );
});
