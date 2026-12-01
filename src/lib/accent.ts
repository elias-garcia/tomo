import colors from "tailwindcss/colors";

// The accent palette and the five tokens drawn from it (DESIGN.md §2.1).
// The values come from Tailwind's colour table, which is in oklch(); the
// site writes sRGB hex, as tokens.css does and satori needs.

const neutrals = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "mauve",
  "olive",
  "mist",
  "taupe",
] as const;

// Tailwind's table holds keywords and black and white beside its palettes.
const notPalettes = [
  "inherit",
  "current",
  "transparent",
  "black",
  "white",
] as const;

export type Accent = Exclude<
  keyof typeof colors,
  (typeof neutrals)[number] | (typeof notPalettes)[number]
>;

const notAccents = new Set<string>([...neutrals, ...notPalettes]);

function isAccent(name: string): name is Accent {
  return name in colors && !notAccents.has(name);
}

// Every palette the setting accepts, in the table's order.
export const accents: readonly Accent[] = Object.keys(colors).filter(isAccent);

type Step = keyof (typeof colors)[Accent];

export type AccentToken =
  "accent" | "tint" | "tint-strong" | "accent-line" | "code-literal";

export type AccentValue = { token: AccentToken; step: Step; hex: string };

const minimumContrast = 4.5;

export function oklchToHex(value: string): string {
  const number = String.raw`\d+(?:\.\d+)?`;
  const match = new RegExp(
    String.raw`^oklch\((${number})% (${number}) (${number})\)$`,
  ).exec(value);
  if (match === null) {
    throw new Error(`Not an oklch() colour: ${value}`);
  }
  const [lightness, chroma, hue] = match.slice(1).map(Number);
  if (lightness === undefined || chroma === undefined || hue === undefined) {
    throw new Error(`Not an oklch() colour: ${value}`);
  }
  // OKLab, then linear sRGB (Björn Ottosson's matrices), then the sRGB
  // curve. A colour outside sRGB is clipped, as Tailwind's own hex is.
  const l = lightness / 100;
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short,
  ];
  return `#${linear
    .map((channel) => {
      const clipped = Math.min(1, Math.max(0, channel));
      const encoded =
        clipped <= 0.0031308
          ? 12.92 * clipped
          : 1.055 * clipped ** (1 / 2.4) - 0.055;
      return Math.round(encoded * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

// WCAG 2's contrast ratio between two hex colours.
export function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(first), luminance(second)].sort(
    (x, y) => y - x,
  );
  return ((lighter ?? 0) + 0.05) / ((darker ?? 0) + 0.05);
}

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [red = 0, green = 0, blue = 0] = channels;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function hexOf(accent: Accent, step: Step): string {
  return oklchToHex(colors[accent][step]);
}

// The light accent is 600 when it reads at 4.5:1 as text on the page, on a
// surface and on its own tint, which accent text sits on; otherwise 700.
export function lightAccentStep(
  accent: Accent,
  page: { bg: string; surface: string },
): Step {
  const backgrounds = [page.bg, page.surface, hexOf(accent, "50")];
  const step = (["600", "700"] as const).find((candidate) =>
    backgrounds.every(
      (background) =>
        contrast(hexOf(accent, candidate), background) >= minimumContrast,
    ),
  );
  if (step === undefined) {
    throw new Error(
      `The ${accent} palette has no accent step that reads at ${minimumContrast}:1 on the page, a surface and its tint: neither 600 nor 700. Choose another accent in src/site.config.ts.`,
    );
  }
  return step;
}

export function accentValues(
  accent: Accent,
  page: { bg: string; surface: string },
): { light: AccentValue[]; dark: AccentValue[] } {
  const value = (token: AccentToken, step: Step): AccentValue => ({
    token,
    step,
    hex: hexOf(accent, step),
  });
  return {
    light: [
      value("accent", lightAccentStep(accent, page)),
      value("tint", "50"),
      value("tint-strong", "100"),
      value("accent-line", "300"),
      value("code-literal", "800"),
    ],
    dark: [
      value("accent", "400"),
      value("tint", "950"),
      value("tint-strong", "900"),
      value("accent-line", "700"),
      value("code-literal", "200"),
    ],
  };
}
