import logoSource from "../assets/logo.svg?raw";
import { iconPng } from "./icon-png.ts";
import { icoFromPngs } from "./ico.ts";
import { checkLogo, colouredLogo } from "./logo.ts";
import { readTokenColours } from "./tokens.ts";

// The favicon and the app icons, drawn at build time from the logo in the
// accent's tokens. The app icons have no dark version: the mark in the light
// accent on the light page's background.

// The mark's height is a share of the icon's side, as the canvas draws it,
// and its width is capped so a wide logo stays inside the tile; the maskable
// icon's mark stays inside the safe circle launchers crop to.
export const appIcons = [
  { name: "apple-touch-icon", size: 180, markHeight: 0.5625, markWidth: 0.8 },
  { name: "icon-192", size: 192, markHeight: 0.5625, markWidth: 0.8 },
  { name: "icon-512", size: 512, markHeight: 0.5625, markWidth: 0.8 },
  { name: "icon-maskable-512", size: 512, markHeight: 0.46, markWidth: 0.6 },
] as const;

export type AppIcon = (typeof appIcons)[number];

const logo = checkLogo(logoSource);

const icoSizes = [16, 32, 48];
const icoTile = { markHeight: 0.79, markWidth: 0.85, radius: 0.125 };

async function lightIconColours() {
  const colour = await readTokenColours();
  return {
    mark: colour("light", "accent"),
    background: colour("light", "bg"),
  };
}

export async function renderAppIcon(icon: AppIcon): Promise<Buffer> {
  const colours = await lightIconColours();
  return iconPng(colouredLogo(logo, colours.mark), colours.background, icon);
}

export async function renderFaviconIco(): Promise<Uint8Array<ArrayBuffer>> {
  const colours = await lightIconColours();
  const images = await Promise.all(
    icoSizes.map(async (size) => ({
      size,
      png: await iconPng(colouredLogo(logo, colours.mark), colours.background, {
        size,
        ...icoTile,
      }),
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
