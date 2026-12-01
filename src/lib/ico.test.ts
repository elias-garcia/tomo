import assert from "node:assert/strict";
import { test } from "node:test";
import { icoFromPngs } from "./ico.ts";

test("icoFromPngs writes a header, one entry per image, then the images", () => {
  const small = new Uint8Array([1, 2, 3]);
  const large = new Uint8Array([4, 5]);
  const file = icoFromPngs([
    { size: 16, png: small },
    { size: 256, png: large },
  ]);
  const view = new DataView(file.buffer);

  assert.equal(file.byteLength, 6 + 2 * 16 + 3 + 2);
  assert.equal(view.getUint16(0, true), 0);
  assert.equal(view.getUint16(2, true), 1);
  assert.equal(view.getUint16(4, true), 2);

  assert.equal(view.getUint8(6), 16);
  assert.equal(view.getUint16(6 + 6, true), 32);
  assert.equal(view.getUint32(6 + 8, true), 3);
  assert.equal(view.getUint32(6 + 12, true), 38);

  // 256 is written as 0.
  assert.equal(view.getUint8(22), 0);
  assert.equal(view.getUint32(22 + 12, true), 41);

  assert.deepEqual([...file.subarray(38)], [1, 2, 3, 4, 5]);
});
