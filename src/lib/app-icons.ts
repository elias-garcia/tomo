import sharp from "sharp";
import { icoFromPngs } from "./ico.ts";
import { iconSvg, logoSvg } from "./logo.ts";
import { readTokenColours } from "./tokens.ts";

// The favicon and the app icons, drawn at build time from the logo in the
// accent's tokens (DESIGN.md §2.1). The app icons have no dark version: the
// mark in the light accent on the light page's background.

// The mark's height is a share of the icon's side; the maskable icon's
// stays inside the safe zone launchers crop to.
export const appIcons = [
  { name: "apple-touch-icon", size: 180, markHeight: 0.5625 },
  { name: "icon-192", size: 192, markHeight: 0.5625 },
  { name: "icon-512", size: 512, markHeight: 0.5625 },
  { name: "icon-maskable-512", size: 512, markHeight: 0.46 },
] as const;

export type AppIcon = (typeof appIcons)[number];

// favicon.ico: the sizes a browser picks from, on a tile with rounded
// corners, transparent outside it.
const icoSizes = [16, 32, 48];
const icoTile = { markHeight: 0.79, radius: 0.125 };

async function lightIconColours() {
  const colour = await readTokenColours();
  return {
    mark: colour("light", "accent"),
    fold: colour("light", "logo-shade"),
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
  return logoSvg(
    { mark: colour("light", "accent"), fold: colour("light", "logo-shade") },
    colour("dark", "accent"),
  );
}
