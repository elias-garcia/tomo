import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { iconPng } from "./icon-png.ts";

const mark = (width: number, height: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${String(width)} ${String(height)}"><rect width="${String(width)}" height="${String(height)}" fill="#000000"/></svg>`;

// Where the mark sits on the tile: the box left once the background is trimmed.
async function markBox(png: Buffer) {
  const { info } = await sharp(png)
    .trim({ background: "#ffffff" })
    .toBuffer({ resolveWithObject: true });
  return {
    left: -(info.trimOffsetLeft ?? 0),
    top: -(info.trimOffsetTop ?? 0),
    width: info.width,
    height: info.height,
  };
}

const tile = { size: 100, markHeight: 0.5, markWidth: 0.8 };

test("iconPng sizes a mark by its height, centred", async () => {
  assert.deepEqual(
    await markBox(await iconPng(mark(36, 72), "#ffffff", tile)),
    {
      left: 38,
      top: 25,
      width: 25,
      height: 50,
    },
  );
});

test("iconPng caps a wide mark's width, centred", async () => {
  assert.deepEqual(
    await markBox(await iconPng(mark(400, 100), "#ffffff", tile)),
    {
      left: 10,
      top: 40,
      width: 80,
      height: 20,
    },
  );
});

test("iconPng fits a mark of any size the file gives", async () => {
  const tiny = await markBox(await iconPng(mark(2.5, 2.5), "#ffffff", tile));
  const large = await markBox(await iconPng(mark(4096, 4096), "#ffffff", tile));
  assert.equal(tiny.height, 50);
  assert.equal(large.height, 50);
});
