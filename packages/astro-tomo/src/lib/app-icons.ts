import sharp from "sharp";
import logo from "/src/assets/logo.svg?raw";
import { icoFromPngs } from "./ico.ts";
import { type IconColours, iconSvg } from "./icon-svg.ts";
import { readTokenColours } from "./token-colours.ts";

// The favicon and the app icons, drawn at build time from the logo in the
// accent's tokens. The app icons have no dark version: the mark in the light
// accent on the light page's background.

// The logo fits a square whose side is a share of the icon's, so a logo of
// any shape stays inside the maskable icon's safe zone launchers crop to.
export const appIcons = [
  { name: "apple-touch-icon", size: 180, markSide: 0.5625 },
  { name: "icon-192", size: 192, markSide: 0.5625 },
  { name: "icon-512", size: 512, markSide: 0.5625 },
  { name: "icon-maskable-512", size: 512, markSide: 0.46 },
] as const;

export type AppIcon = (typeof appIcons)[number];

const icoSizes = [16, 32, 48];
const icoTile = { markSide: 0.79, radius: 0.125 };
const faviconSize = 32;

async function lightIconColours(): Promise<IconColours> {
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
  return png(iconSvg(logo, await lightIconColours(), icon));
}

export async function renderFaviconIco(): Promise<Uint8Array<ArrayBuffer>> {
  const colours = await lightIconColours();
  const images = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      png: await png(iconSvg(logo, colours, { size, ...icoTile })),
    })),
  );
  return icoFromPngs(images);
}

// The favicon in SVG follows the visitor's colour scheme, as the header's
// logo does.
export async function renderFaviconSvg(): Promise<string> {
  const colour = await readTokenColours();
  return iconSvg(
    logo,
    { mark: colour("light", "accent"), darkMark: colour("dark", "accent") },
    { size: faviconSize, markSide: 1 },
  );
}
