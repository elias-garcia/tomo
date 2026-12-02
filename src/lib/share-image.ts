import { readFile } from "node:fs/promises";
import satori from "satori";
import sharp from "sharp";
import { readTokenColours } from "./tokens.ts";

// Share images (DESIGN.md, Share images): 1200×630 pictures, always in the
// dark theme, rendered at build time. Sizes are the design's own, in pixels
// of the picture. File paths are relative to the project root, where Astro
// runs: bundling moves this module.

export const shareImageSize = { width: 1200, height: 630 } as const;

const padding = 80;
const contentWidth = shareImageSize.width - 2 * padding;
const photoGap = 40;
const nameToRole = 8;
const titleToDescription = 24;
const headingSize = { regular: 84, long: 68 } as const;
const headingLineHeight = 1.1;
const secondarySize = 44;
const secondaryLineHeight = 1.35;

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

// Satori reads woff, not the woff2 the page ships. Latin and extended Latin,
// so names like "Łukasz" or "Ödön" render too.
async function fonts() {
  const files = [
    { subset: "latin", weight: 400 },
    { subset: "latin-ext", weight: 400 },
    { subset: "latin", weight: 600 },
    { subset: "latin-ext", weight: 600 },
  ] as const;
  return Promise.all(
    files.map(async ({ subset, weight }) => ({
      name: "Inter",
      data: await readFile(
        `node_modules/@fontsource/inter/files/inter-${subset}-${String(weight)}-normal.woff`,
      ),
      weight,
      style: "normal" as const,
    })),
  );
}

type Fonts = Awaited<ReturnType<typeof fonts>>;

function headingStyle(fontSize: number): Style {
  return {
    fontSize,
    lineHeight: headingLineHeight,
    fontWeight: 600,
    letterSpacing: "-0.025em",
  };
}

const secondaryStyle: Style = {
  fontSize: secondarySize,
  lineHeight: secondaryLineHeight,
};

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
  fontData: Fonts,
): Promise<number> {
  const svg = await satori(
    element(
      "div",
      {
        display: "block",
        width,
        fontFamily: "Inter",
        ...headingStyle(fontSize),
      },
      text,
    ),
    { width, fonts: fontData },
  );
  const height = Number(/height="([\d.]+)"/.exec(svg)?.[1]);
  if (!Number.isFinite(height) || height <= 0) {
    throw new Error("Satori's SVG has no height to count the lines from.");
  }
  return Math.round(height / (fontSize * headingLineHeight));
}

// A heading too long for `regularLines` at the regular size steps down to
// the long size, where it may take `longLines`.
async function fitHeading(
  text: string,
  width: { regular: number; long: number },
  lines: { regular: number; long: number },
  fontData: Fonts,
): Promise<{ fontSize: number; lines: number }> {
  const regular = await lineCount(
    text,
    headingSize.regular,
    width.regular,
    fontData,
  );
  if (regular <= lines.regular) {
    return { fontSize: headingSize.regular, lines: regular };
  }
  const long = await lineCount(text, headingSize.long, width.long, fontData);
  return { fontSize: headingSize.long, lines: Math.min(long, lines.long) };
}

type Colour = Awaited<ReturnType<typeof readTokenColours>>;

async function render(
  content: (fontData: Fonts, colour: Colour) => Promise<SatoriElement>,
): Promise<Buffer> {
  const [colour, fontData] = await Promise.all([readTokenColours(), fonts()]);
  const frame = element(
    "div",
    {
      display: "flex",
      alignItems: "center",
      boxSizing: "border-box",
      width: shareImageSize.width,
      height: shareImageSize.height,
      padding,
      overflow: "hidden",
      background: colour("dark", "bg"),
      color: colour("dark", "text"),
      fontFamily: "Inter",
    },
    await content(fontData, colour),
  );
  const svg = await satori(frame, { ...shareImageSize, fonts: fontData });
  return sharp(Buffer.from(svg)).png().toBuffer();
}

export async function renderSiteImage(options: {
  name: string;
  role: string;
}): Promise<Buffer> {
  const portrait = await sharp(await readFile("src/assets/avatar.jpg"))
    .resize(432, 432)
    .jpeg()
    .toBuffer();
  return render(async (fontData, colour) => {
    // The photo is as tall as the text beside it (DESIGN.md, Share images).
    // The long size's width leaves room for the tallest photo, beside two
    // lines.
    const twoLinePhoto =
      2 * headingSize.long * headingLineHeight +
      nameToRole +
      secondarySize * secondaryLineHeight;
    const name = await fitHeading(
      options.name,
      {
        regular: contentWidth - photoGap - 160,
        long: contentWidth - photoGap - Math.round(twoLinePhoto),
      },
      { regular: 1, long: 2 },
      fontData,
    );
    const photo = Math.round(
      name.lines * name.fontSize * headingLineHeight +
        nameToRole +
        secondarySize * secondaryLineHeight,
    );
    return element(
      "div",
      {
        display: "flex",
        alignItems: "center",
        gap: photoGap,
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
          gap: nameToRole,
          minWidth: 0,
        },
        clamped(options.name, headingStyle(name.fontSize), name.lines),
        clamped(
          options.role,
          { ...secondaryStyle, color: colour("dark", "text-2") },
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
  return render(async (fontData, colour) => {
    const title = await fitHeading(
      options.title,
      { regular: contentWidth, long: contentWidth },
      { regular: 2, long: 3 },
      fontData,
    );
    return element(
      "div",
      {
        display: "flex",
        flexDirection: "column",
        gap: titleToDescription,
        width: contentWidth,
      },
      clamped(
        options.title,
        { ...headingStyle(title.fontSize), textWrap: "balance" },
        title.lines,
      ),
      clamped(
        options.description,
        { ...secondaryStyle, color: colour("dark", "text-2") },
        2,
      ),
    );
  });
}
