import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  colourIn,
  darkRoot,
  darkStart,
  joinThemeBlocks,
  themeBlocks,
} from "./tokens.ts";

// tokens.css's blocks, forced colours included, and the accent's.
const tokens = `:root {
  --bg: #ffffff;
}

${darkStart} {
  ${darkRoot} {
    --bg: #09090b;
  }
}

@media (forced-colors: active) {
  :root {
    --accent: LinkText;
    --tint: Canvas;
  }
}
`;
const accent = `:root {
  --accent: #4f39f6;
  --tint: #eef2ff;
}

${darkStart} {
  ${darkRoot} {
    --accent: #7c86ff;
    --tint: #1e1a4d;
  }
}
`;

const tokenBlocks = themeBlocks(tokens, "tokens.css");
const accentBlocks = themeBlocks(accent, "the accent");
const { light, dark } = joinThemeBlocks(tokenBlocks, accentBlocks);

test("themeBlocks splits a file at the dark media query", () => {
  assert.ok(tokenBlocks.light.includes("#ffffff"));
  assert.ok(!tokenBlocks.light.includes("#09090b"));
  assert.ok(tokenBlocks.dark.startsWith(darkStart));
  assert.throws(
    () => themeBlocks(":root { --bg: #ffffff; }", "light.css"),
    /light\.css/,
  );
});

test("colourIn reads each theme's hex value from the joined blocks", () => {
  assert.equal(colourIn(light, "light", "bg", "test"), "#ffffff");
  assert.equal(colourIn(dark, "dark", "bg", "test"), "#09090b");
  assert.equal(colourIn(light, "light", "accent", "test"), "#4f39f6");
});

test("colourIn skips forced colours and the light value in the dark theme", () => {
  assert.equal(colourIn(dark, "dark", "accent", "test"), "#7c86ff");
  assert.equal(colourIn(dark, "dark", "tint", "test"), "#1e1a4d");
});

test("colourIn names the file when a token has no hex value", () => {
  assert.throws(
    () => colourIn(light, "light", "missing", "tokens.css"),
    /No light value for --missing in tokens\.css/,
  );
});

test("tokens.css's dark block uses the selector the accent is written with", async () => {
  const { dark } = themeBlocks(
    await readFile(new URL("../styles/tokens.css", import.meta.url), "utf8"),
    "tokens.css",
  );
  const firstRule = dark
    .split("\n")
    .slice(1)
    .find((line) => line.trimEnd().endsWith("{"));
  assert.equal(firstRule, `  ${darkRoot} {`);
});
