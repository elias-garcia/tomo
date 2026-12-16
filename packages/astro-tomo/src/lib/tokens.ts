// Reads colours from tokens.css and from the accent's stylesheet
// (src/lib/accent-stylesheet.ts), theme by theme.

export const darkStart = "@media (prefers-color-scheme: dark)";
// tokens.css's dark selector, inside darkStart: it leaves the CV's print page
// (data-palette="light") light, and :where() keeps the forced colours winning.
export const darkRoot = ':root:where(:not([data-palette="light"]))';

export type Theme = "light" | "dark";

// The light block is everything before the dark media query; the dark one
// runs from there to the end of the file. A token's first value after that
// point is its dark one.
export function themeBlocks(css: string, path: string): Record<Theme, string> {
  const darkAt = css.indexOf(darkStart);
  if (darkAt === -1) {
    throw new Error(`No "${darkStart}" block in ${path}.`);
  }
  return { light: css.slice(0, darkAt), dark: css.slice(darkAt) };
}

export function colourIn(
  block: string,
  theme: Theme,
  name: string,
  source: string,
): string {
  const value = new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, "i").exec(
    block,
  )?.[1];
  if (value === undefined) {
    throw new Error(`No ${theme} value for --${name} in ${source}.`);
  }
  return value;
}

// Joined per theme, not as whole files, so the accent's light values never land
// in the dark block, and a token's first hex value there is its dark one.
export function joinThemeBlocks(
  tokens: Record<Theme, string>,
  accent: Record<Theme, string>,
): Record<Theme, string> {
  return {
    light: tokens.light + accent.light,
    dark: tokens.dark + accent.dark,
  };
}
