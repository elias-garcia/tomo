import { readFile } from "node:fs/promises";

// The colours in tokens.css and in accent.css (the accent's, which
// `npm run generate:accent` writes), for every colour the build writes outside
// the CSS (images, icons, the page's theme colour, the web app manifest). The
// paths are relative to the project root, where Astro and the scripts run:
// bundling moves this module.

export const tokensPath = "src/styles/tokens.css";
export const accentPath = "src/styles/accent.css";

export const darkStart = "@media (prefers-color-scheme: dark)";

type Theme = "light" | "dark";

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

async function readBlocks(path: string): Promise<Record<Theme, string>> {
  return themeBlocks(await readFile(path, "utf8"), path);
}

export async function readTokenColours(): Promise<
  (theme: Theme, name: string) => string
> {
  const [tokens, accent] = await Promise.all([
    readBlocks(tokensPath),
    readBlocks(accentPath),
  ]);
  const blocks: Record<Theme, string> = {
    light: tokens.light + accent.light,
    dark: tokens.dark + accent.dark,
  };
  return (theme, name) =>
    colourIn(blocks[theme], theme, name, `${tokensPath} or ${accentPath}`);
}
