import assert from "node:assert/strict";
import { test } from "node:test";
import {
  accents,
  accentValues,
  contrast,
  lightAccentStep,
  oklchToHex,
} from "./accent.ts";

const page = { bg: "#ffffff", surface: "#fafafa" };

test("oklchToHex writes Tailwind's colours as sRGB hex", () => {
  assert.equal(oklchToHex("oklch(51.1% 0.262 276.966)"), "#4f39f6");
  assert.equal(oklchToHex("oklch(96.2% 0.018 272.314)"), "#eef2ff");
  assert.throws(() => oklchToHex("#4f39f6"));
  assert.throws(() => oklchToHex("oklch(1.2.3% 0.1 270)"));
});

test("contrast is WCAG's ratio, the same either way round", () => {
  assert.equal(contrast("#ffffff", "#000000"), 21);
  assert.equal(contrast("#4f39f6", "#ffffff"), contrast("#ffffff", "#4f39f6"));
});

test("lightAccentStep keeps 600 when it reads at 4.5:1, else 700", () => {
  assert.equal(lightAccentStep("indigo", page), "600");
  assert.equal(lightAccentStep("emerald", page), "700");
  assert.equal(lightAccentStep("red", page), "700");
});

test("accentValues with indigo are the site's colours before the setting", () => {
  const { light, dark } = accentValues("indigo", page);
  assert.deepEqual(
    light.map(({ token, hex }) => [token, hex]),
    [
      ["accent", "#4f39f6"],
      ["tint", "#eef2ff"],
      ["tint-strong", "#e0e7ff"],
      ["accent-line", "#a3b3ff"],
      ["code-literal", "#372aac"],
    ],
  );
  assert.deepEqual(
    dark.map(({ token, hex }) => [token, hex]),
    [
      ["accent", "#7c86ff"],
      ["tint", "#1e1a4d"],
      ["tint-strong", "#312c85"],
      ["accent-line", "#432dd7"],
      ["code-literal", "#c6d2ff"],
    ],
  );
});

test("accents are Tailwind's 17 colour palettes", () => {
  // A palette a Tailwind release adds fails here, so it joins on purpose.
  assert.deepEqual(accents, [
    "red",
    "orange",
    "amber",
    "yellow",
    "lime",
    "green",
    "emerald",
    "teal",
    "cyan",
    "sky",
    "blue",
    "indigo",
    "violet",
    "purple",
    "fuchsia",
    "pink",
    "rose",
  ]);
});

test("every accent palette has a light step that passes", () => {
  for (const accent of accents) {
    assert.doesNotThrow(() => accentValues(accent, page), accent);
  }
});
