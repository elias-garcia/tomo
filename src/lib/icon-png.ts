import sharp from "sharp";

// An icon: a mark, an SVG in its final colour, centred on a square tile.

// sharp reads an SVG's size at 72 dpi. The mark is drawn larger than it
// shows and scaled down, which keeps the smallest favicons sharp whatever
// size the file gives.
const oversampling = 4;
const densityRange = { min: 1, max: 100_000 };

// `markHeight`, `markWidth` and `radius` are shares of the side.
export async function iconPng(
  markSvg: string,
  background: string,
  {
    size,
    markHeight,
    markWidth,
    radius = 0,
  }: { size: number; markHeight: number; markWidth: number; radius?: number },
): Promise<Buffer> {
  const box = {
    width: Math.round(size * markWidth),
    height: Math.round(size * markHeight),
  };
  const markBuffer = Buffer.from(markSvg);
  const { width, height } = await sharp(markBuffer).metadata();
  const density =
    72 * oversampling * Math.min(box.width / width, box.height / height);
  const mark = await sharp(markBuffer, {
    density: Math.min(Math.max(density, densityRange.min), densityRange.max),
  })
    .resize({ ...box, fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
  const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}"><rect width="${String(size)}" height="${String(size)}" rx="${String(size * radius)}" fill="${background}"/></svg>`;
  return sharp(Buffer.from(tile))
    .composite([
      {
        input: mark.data,
        left: Math.round((size - mark.info.width) / 2),
        top: Math.round((size - mark.info.height) / 2),
      },
    ])
    .png()
    .toBuffer();
}
