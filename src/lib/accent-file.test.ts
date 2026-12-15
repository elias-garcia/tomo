import assert from "node:assert/strict";
import { test } from "node:test";
import { accentValues } from "./accent.ts";
import { accentCss } from "./accent-file.ts";
import { colourIn, themeBlocks } from "./tokens.ts";

const values = accentValues("indigo", { bg: "#ffffff", surface: "#fafafa" });
const css = accentCss("indigo", values);
const blocks = themeBlocks(css, "accent.css");

test("accentCss writes every token's value in its theme's block", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const { token, hex } of values[theme]) {
      assert.equal(colourIn(blocks[theme], theme, token, "accent.css"), hex);
    }
  }
});

test("accentCss uses tokens.css's selectors and names each shade", () => {
  assert.match(css, /^:root \{$/m);
  assert.match(
    css,
    /^@media \(prefers-color-scheme: dark\) \{\n {2}:root:where\(:not\(\[data-palette="light"\]\)\) \{$/m,
  );
  assert.match(css, /--accent: #[0-9a-f]{6}; \/\* indigo-\d+ \*\//);
});
