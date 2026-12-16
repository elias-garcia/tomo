import { experimental_getFontFileURL, fontData } from "astro:assets";
import { readFile } from "node:fs/promises";
import satori from "satori";
import sharp from "sharp";
import { settings } from "virtual:astro-tomo/settings";
import { readTokenColours } from "./token-colours.ts";

// Share images: 1200×630 pictures, always in the dark theme, rendered at build
// time. Sizes are the design's own, in pixels of the picture. File paths are
// relative to the site's root, where Astro runs: bundling moves this module.

export const shareImageSize = { width: 1200, height: 630 } as const;

const padding = 80;
const contentWidth = shareImageSize.width - 2 * padding;
const headingLineHeight = 1.1;
const secondaryLineHeight = 1.35;

// The site's card is larger: LinkedIn shows it at 128×72.
const site = {
  heading: { regular: 116, long: 92 },
  secondary: 56,
  photoGap: 48,
  nameToRole: 8,
} as const;
const post = {
  heading: { regular: 84, long: 68 },
  secondary: 44,
  titleToDescription: 24,
} as const;

// A value for each heading size: the regular one and the long one.
type PerSize = { regular: number; long: number };

type Style = Record<string, string | number>;
type SatoriElement = {
  type: string;
  props: { style?: Style; src?: string; children?: (SatoriElement | string)[] };
};

function element(
  type: string,
  style: Style,
  ...children: (SatoriElement | string)[]
): SatoriElement {
  return { type, props: { style, children } };
}

// The site's font as the static files the Fonts API downloads for it
// (index.ts): Satori reads no woff2. Each file holds every subset, so
// names like "Łukasz" or "Ödön" render too.
async function fonts() {
  const faces = fontData["--font-static"];
  if (faces === undefined) {
    throw new Error(
      "The integration (index.ts) gives no `--font-static` font for the share images.",
    );
  }
  return Promise.all(
    ([400, 600] as const).map(async (weight) => {
      const face = faces.find((font) => font.weight === String(weight));
      if (face === undefined) {
        throw new Error(
          `The font "${settings.font}" (\`font\` in astro-tomo's options) has no ${String(weight)} weight for the share images.`,
        );
      }
      const url = face.src[0]?.url;
      if (url === undefined) {
        throw new Error(
          `The ${String(weight)} weight of the font "${settings.font}" has no file for the share images.`,
        );
      }
      const response = await fetch(experimental_getFontFileURL(url));
      if (!response.ok) {
        throw new Error(
          `Couldn't read the ${String(weight)} weight of the font "${settings.font}" for the share images (${url}): ${String(response.status)}.`,
        );
      }
      return {
        name: settings.font,
        data: await response.arrayBuffer(),
        weight,
        style: "normal" as const,
      };
    }),
  );
}

type Fonts = Awaited<ReturnType<typeof fonts>>;

// Read once for every share image: the files don't change during a build.
let loadedFonts: ReturnType<typeof fonts> | undefined;

function loadFonts(): ReturnType<typeof fonts> {
  loadedFonts ??= fonts();
  return loadedFonts;
}

function headingStyle(fontSize: number): Style {
  return {
    fontSize,
    lineHeight: headingLineHeight,
    fontWeight: 600,
    letterSpacing: "-0.025em",
  };
}

function secondaryStyle(fontSize: number, colour: string): Style {
  return { fontSize, lineHeight: secondaryLineHeight, color: colour };
}

// At most `lines` lines, ending in an ellipsis. The bottom padding, taken
// back by the margin, keeps a clamp from clipping the letters that hang
// below the line (g, p, y).
function clamped(text: string, style: Style, lines: number): SatoriElement {
  return element(
    "div",
    {
      display: "block",
      lineClamp: lines,
      textOverflow: "ellipsis",
      paddingBottom: "0.08em",
      marginBottom: "-0.08em",
      ...style,
    },
    text,
  );
}

// How many lines `text` takes in `width`, laid out by Satori itself, so the
// count matches the picture: without a height, its picture is exactly as
// tall as the text.
async function lineCount(
  text: string,
  fontSize: number,
  width: number,
  satoriFonts: Fonts,
): Promise<number> {
  const svg = await satori(
    element(
      "div",
      {
        display: "block",
        width,
        fontFamily: settings.font,
        ...headingStyle(fontSize),
      },
      text,
    ),
    { width, fonts: satoriFonts },
  );
  const height = Number(/height="([\d.]+)"/.exec(svg)?.[1]);
  if (!Number.isFinite(height) || height <= 0) {
    throw new Error("Satori's SVG has no height to count the lines from.");
  }
  return Math.round(height / (fontSize * headingLineHeight));
}

// The fewest lines `text` fits in at `fontSize`, up to `maxLines`, where the
// room for it may depend on how many lines it takes (a photo beside it grows
// with them). Past `maxLines`, it reports `maxLines` lines and doesn't fit.
async function fewestLines(
  text: string,
  fontSize: number,
  width: (lines: number) => number,
  maxLines: number,
  satoriFonts: Fonts,
): Promise<{ lines: number; fits: boolean }> {
  for (let lines = 1; lines <= maxLines; lines += 1) {
    const taken = await lineCount(text, fontSize, width(lines), satoriFonts);
    if (taken <= lines) {
      return { lines: taken, fits: true };
    }
  }
  return { lines: maxLines, fits: false };
}

// A heading too long for `lines.regular` at the regular size steps down to
// the long size, where it may take `lines.long`.
async function fitHeading(
  text: string,
  size: PerSize,
  width: (fontSize: number, lines: number) => number,
  lines: PerSize,
  satoriFonts: Fonts,
): Promise<{ fontSize: number; lines: number }> {
  const regular = await fewestLines(
    text,
    size.regular,
    (count) => width(size.regular, count),
    lines.regular,
    satoriFonts,
  );
  if (regular.fits) {
    return { fontSize: size.regular, lines: regular.lines };
  }
  const long = await fewestLines(
    text,
    size.long,
    (count) => width(size.long, count),
    lines.long,
    satoriFonts,
  );
  return { fontSize: size.long, lines: long.lines };
}

type Colour = Awaited<ReturnType<typeof readTokenColours>>;

async function render(
  content: (satoriFonts: Fonts, colour: Colour) => Promise<SatoriElement>,
): Promise<Buffer> {
  const [colour, satoriFonts] = await Promise.all([
    readTokenColours(),
    loadFonts(),
  ]);
  const frame = element(
    "div",
    {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      boxSizing: "border-box",
      width: shareImageSize.width,
      height: shareImageSize.height,
      padding,
      overflow: "hidden",
      background: colour("dark", "bg"),
      color: colour("dark", "text"),
      fontFamily: settings.font,
    },
    await content(satoriFonts, colour),
  );
  const svg = await satori(frame, { ...shareImageSize, fonts: satoriFonts });
  // Opaque, so the picture carries no alpha channel it doesn't use.
  return sharp(Buffer.from(svg))
    .flatten({ background: colour("dark", "bg") })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

export async function renderSiteImage(options: {
  name: string;
  role: string;
}): Promise<Buffer> {
  const portrait = await sharp(await readFile("src/assets/avatar.jpg"))
    .resize(572, 572)
    .jpeg()
    .toBuffer();
  // The photo is as tall as the text beside it, whatever size and number of
  // lines the name ends up with.
  const photoBeside = (fontSize: number, lines: number) =>
    Math.round(
      lines * fontSize * headingLineHeight +
        site.nameToRole +
        site.secondary * secondaryLineHeight,
    );
  return render(async (satoriFonts, colour) => {
    const name = await fitHeading(
      options.name,
      site.heading,
      (fontSize, lines) =>
        contentWidth - site.photoGap - photoBeside(fontSize, lines),
      { regular: 1, long: 2 },
      satoriFonts,
    );
    const photo = photoBeside(name.fontSize, name.lines);
    return element(
      "div",
      {
        display: "flex",
        alignItems: "center",
        gap: site.photoGap,
        maxWidth: "100%",
      },
      {
        type: "img",
        props: {
          src: `data:image/jpeg;base64,${portrait.toString("base64")}`,
          style: {
            width: photo,
            height: photo,
            flexShrink: 0,
            borderRadius: photo / 2,
          },
        },
      },
      element(
        "div",
        {
          display: "flex",
          flexDirection: "column",
          gap: site.nameToRole,
          minWidth: 0,
        },
        clamped(options.name, headingStyle(name.fontSize), name.lines),
        clamped(
          options.role,
          secondaryStyle(site.secondary, colour("dark", "text-2")),
          1,
        ),
      ),
    );
  });
}

export async function renderPostImage(options: {
  title: string;
  description: string;
}): Promise<Buffer> {
  return render(async (satoriFonts, colour) => {
    const title = await fitHeading(
      options.title,
      post.heading,
      () => contentWidth,
      { regular: 2, long: 3 },
      satoriFonts,
    );
    return element(
      "div",
      {
        display: "flex",
        flexDirection: "column",
        gap: post.titleToDescription,
        width: contentWidth,
      },
      clamped(
        options.title,
        { ...headingStyle(title.fontSize), textWrap: "balance" },
        title.lines,
      ),
      clamped(
        options.description,
        secondaryStyle(post.secondary, colour("dark", "text-2")),
        2,
      ),
    );
  });
}
