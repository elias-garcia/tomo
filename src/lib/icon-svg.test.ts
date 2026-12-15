import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { iconSvg } from "./icon-svg.ts";

// The tests' own logo, so replacing the site's leaves them as they are.
const logo =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 10" fill="currentColor"><path d="M0,0H40V10H0Z"/></svg>';

test("iconSvg centres the logo in a square of its share of the icon", () => {
  const svg = iconSvg(
    logo,
    { mark: "#4f39f6" },
    { size: 192, markHeight: 0.5 },
  );

  assert.match(svg, /^<svg [^>]*width="192" height="192"[^>]*color="#4f39f6">/);
  assert.ok(
    svg.includes(`<svg x="48" y="48" width="96" height="96">${logo}</svg>`),
  );
});

test("iconSvg follows the colour scheme only with a dark mark", () => {
  const dark = "@media (prefers-color-scheme: dark){:root{color:#7c86ff}}";
  const box = { size: 32, markHeight: 1 };

  assert.ok(
    iconSvg(logo, { mark: "#4f39f6", darkMark: "#7c86ff" }, box).includes(dark),
  );
  assert.ok(!iconSvg(logo, { mark: "#4f39f6" }, box).includes("<style>"));
});

test("iconSvg draws a rounded background only when given one", () => {
  const box = { size: 48, markHeight: 0.79, radius: 0.125 };

  assert.ok(
    iconSvg(logo, { mark: "#4f39f6", background: "#ffffff" }, box).includes(
      '<rect width="48" height="48" rx="6" fill="#ffffff"/>',
    ),
  );
  assert.ok(!iconSvg(logo, { mark: "#4f39f6" }, box).includes("<rect"));
});

test("an icon renders to a PNG of its size", async () => {
  const svg = iconSvg(
    logo,
    { mark: "#4f39f6", background: "#ffffff" },
    { size: 180, markHeight: 0.5 },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  const { format, width, height } = await sharp(png).metadata();

  assert.deepEqual([format, width, height], ["png", 180, 180]);
});
