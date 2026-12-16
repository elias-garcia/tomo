import { accents, accentValues, type AccentValue } from "./accent.ts";
import { colourIn, darkRoot, darkStart, themeBlocks } from "./tokens.ts";

// The accent palette's values (the `accent` option) as a stylesheet,
// virtual:astro-tomo/accent.css, which the integration serves and each page
// imports just before tokens.css: no file is written into the site.

const tokensSource = "tokens.css";

function declarations(
  accent: string,
  values: AccentValue[],
  indent: string,
): string {
  return values
    .map(
      ({ token, step, hex }) =>
        `${indent}--${token}: ${hex}; /* ${accent}-${step} */`,
    )
    .join("\n");
}

// The selectors are tokens.css's own, so tokens.css's forced colours, which
// come after this stylesheet, still win.
export function accentCss(
  accent: string,
  values: { light: AccentValue[]; dark: AccentValue[] },
): string {
  return `:root {
${declarations(accent, values.light, "  ")}
}

${darkStart} {
  ${darkRoot} {
${declarations(accent, values.dark, "    ")}
  }
}
`;
}

// `tokens` is tokens.css's text: the accent's steps are chosen against its
// page and surface colours.
export function accentStylesheet(accent: string, tokens: string): string {
  const palette = accents.find((name) => name === accent);
  if (palette === undefined) {
    throw new Error(
      `Set \`accent\` in astro-tomo's options to one of Tailwind's colour palettes (${accents.join(", ")}), not "${accent}".`,
    );
  }
  const light = themeBlocks(tokens, tokensSource).light;
  return accentCss(
    palette,
    accentValues(palette, {
      bg: colourIn(light, "light", "bg", tokensSource),
      surface: colourIn(light, "light", "surface", tokensSource),
    }),
  );
}
