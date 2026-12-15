import sharp from "sharp";
import logo from "../assets/logo.svg?raw";
import { icoFromPngs } from "./ico.ts";
import { readTokenColours } from "./tokens.ts";

// The favicon and the app icons, drawn at build time from the logo in the
// accent's tokens. The app icons have no dark version: the mark in the light
// accent on the light page's background.

// The logo fits a square whose side is a share of the icon's; the maskable
// icon's stays inside the safe zone launchers crop to.
export const appIcons = [
  { name: "apple-touch-icon", size: 180, markHeight: 0.5625 },
  { name: "icon-192", size: 192, markHeight: 0.5625 },
  { name: "icon-512", size: 512, markHeight: 0.5625 },
  { name: "icon-maskable-512", size: 512, markHeight: 0.46 },
] as const;

export type AppIcon = (typeof appIcons)[number];

const icoSizes = [16, 32, 48];
const icoTile = { markHeight: 0.79, radius: 0.125 };
const faviconSize = 32;

type Colours = { mark: string; background?: string; darkMark?: string };

// The logo fits a square of `markHeight` centred in the icon, and its
// `currentColor` is the icon's `color`. A dark mark follows the visitor's
// colour scheme.
function iconSvg(
  colours: Colours,
  {
    size,
    markHeight,
    radius = 0,
  }: { size: number; markHeight: number; radius?: number },
): string {
  const side = String(size);
  const height = size * markHeight;
  const offset = String((size - height) / 2);
  const scheme =
    colours.darkMark === undefined
      ? ""
      : `<style>@media (prefers-color-scheme: dark){:root{color:${colours.darkMark}}}</style>`;
  const background =
    colours.background === undefined
      ? ""
      : `<rect width="${side}" height="${side}" rx="${String(size * radius)}" fill="${colours.background}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${side}" height="${side}" viewBox="0 0 ${side} ${side}" color="${colours.mark}">${scheme}${background}<svg x="${offset}" y="${offset}" width="${String(height)}" height="${String(height)}">${logo}</svg></svg>`;
}

async function lightIconColours(): Promise<Colours> {
  const colour = await readTokenColours();
  return {
    mark: colour("light", "accent"),
    background: colour("light", "bg"),
  };
}

function png(svg: string): Promise<Buffer> {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function renderAppIcon(icon: AppIcon): Promise<Buffer> {
  return png(iconSvg(await lightIconColours(), icon));
}

export async function renderFaviconIco(): Promise<Uint8Array<ArrayBuffer>> {
  const colours = await lightIconColours();
  const images = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      png: await png(iconSvg(colours, { size, ...icoTile })),
    })),
  );
  return icoFromPngs(images);
}

// The favicon in SVG follows the visitor's colour scheme, as the header's
// logo does.
export async function renderFaviconSvg(): Promise<string> {
  const colour = await readTokenColours();
  return iconSvg(
    { mark: colour("light", "accent"), darkMark: colour("dark", "accent") },
    { size: faviconSize, markHeight: 1 },
  );
}
