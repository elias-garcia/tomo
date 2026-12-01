// An .ico file holding PNG images, which every browser that still asks for
// favicon.ico reads: a 6-byte header, then a 16-byte entry per image, then
// the images.

const headerSize = 6;
const entrySize = 16;

function header(count: number): Uint8Array {
  const view = new DataView(new ArrayBuffer(headerSize));
  view.setUint16(2, 1, true); // type 1: icon
  view.setUint16(4, count, true);
  return new Uint8Array(view.buffer);
}

function entry(size: number, byteLength: number, offset: number): Uint8Array {
  const view = new DataView(new ArrayBuffer(entrySize));
  // A side of 256 is written as 0.
  view.setUint8(0, size % 256);
  view.setUint8(1, size % 256);
  view.setUint16(4, 1, true); // colour planes
  view.setUint16(6, 32, true); // bits per pixel
  view.setUint32(8, byteLength, true);
  view.setUint32(12, offset, true);
  return new Uint8Array(view.buffer);
}

// Each item with where it starts: after the items before it.
function withStarts<Item>(
  items: readonly Item[],
  length: (item: Item) => number,
  from = 0,
): { item: Item; start: number }[] {
  return items.map((item, index) => ({
    item,
    start:
      from +
      items
        .slice(0, index)
        .reduce((total, earlier) => total + length(earlier), 0),
  }));
}

export function icoFromPngs(
  images: readonly { size: number; png: Uint8Array }[],
): Uint8Array<ArrayBuffer> {
  const parts = [
    header(images.length),
    ...withStarts(
      images,
      ({ png }) => png.byteLength,
      headerSize + entrySize * images.length,
    ).map(({ item: { size, png }, start }) =>
      entry(size, png.byteLength, start),
    ),
    ...images.map(({ png }) => png),
  ];
  const placed = withStarts(parts, ({ byteLength }) => byteLength);
  const file = new Uint8Array(
    parts.reduce((total, { byteLength }) => total + byteLength, 0),
  );
  for (const { item, start } of placed) {
    file.set(item, start);
  }
  return file;
}
