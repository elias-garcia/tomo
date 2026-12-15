import sharp from "sharp";
import logoSource from "../assets/logo.svg?raw";
import { icoFromPngs } from "./ico.ts";
import { checkLogo, colouredLogo } from "./logo.ts";
import { readTokenColours } from "./tokens.ts";

// The favicon and the app icons, drawn at build time from the logo in the
// accent's tokens. The app icons have no dark version: the mark in the light
// accent on the light page's background.

// The mark fits in a square whose side is a share of the icon's; the
// maskable icon's stays inside the safe zone launchers crop to.
export const appIcons = [
  { name: "apple-touch-icon", size: 180, markSize: 0.5625 },
  { name: "icon-192", size: 192, markSize: 0.5625 },
  { name: "icon-512", size: 512, markSize: 0.5625 },
  { name: "icon-maskable-512", size: 512, markSize: 0.46 },
] as const;

export type AppIcon = (typeof appIcons)[number];

const logo = checkLogo(logoSource);

const icoSizes = [16, 32, 48];
const icoTile = { markSize: 0.79, radius: 0.125 };

async function lightIconColours() {
  const colour = await readTokenColours();
  return {
    mark: colour("light", "accent"),
    background: colour("light", "bg"),
  };
}

// sharp reads an SVG's size at 72 dpi. The mark is drawn larger than it
// shows and scaled down, which keeps the smallest favicons sharp whatever
// size the file gives.
const oversampling = 4;
const densityRange = { min: 1, max: 100_000 };

// `markSize` and `radius` are shares of the side.
async function iconPng(
  colours: { mark: string; background: string },
  {
    size,
    markSize,
    radius = 0,
  }: { size: number; markSize: number; radius?: number },
): Promise<Buffer> {
  const markSvg = Buffer.from(colouredLogo(logo, colours.mark));
  const box = Math.round(size * markSize);
  const { width, height } = await sharp(markSvg).metadata();
  const density = (72 * oversampling * box) / Math.max(width, height);
  const mark = await sharp(markSvg, {
    density: Math.min(Math.max(density, densityRange.min), densityRange.max),
  })
    .resize({ width: box, height: box, fit: "inside" })
    .png()
    .toBuffer({ resolveWithObject: true });
  const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${String(size)}" height="${String(size)}"><rect width="${String(size)}" height="${String(size)}" rx="${String(size * radius)}" fill="${colours.background}"/></svg>`;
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

export async function renderAppIcon(icon: AppIcon): Promise<Buffer> {
  return iconPng(await lightIconColours(), icon);
}

export async function renderFaviconIco(): Promise<Uint8Array<ArrayBuffer>> {
  const colours = await lightIconColours();
  const images = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      png: await iconPng(colours, { size, ...icoTile }),
    })),
  );
  return icoFromPngs(images);
}

// The favicon in SVG follows the visitor's colour scheme, as the header's
// logo does.
export async function renderFaviconSvg(): Promise<string> {
  const colour = await readTokenColours();
  return colouredLogo(
    logo,
    colour("light", "accent"),
    colour("dark", "accent"),
  );
}
