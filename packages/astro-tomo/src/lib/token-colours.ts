import { settings } from "virtual:astro-tomo/settings";
import tokens from "../styles/tokens.css?raw";
import { accentStylesheet } from "./accent-stylesheet.ts";
import {
  colourIn,
  joinThemeBlocks,
  themeBlocks,
  type Theme,
} from "./tokens.ts";

// The colours in tokens.css and the accent's, for every colour the build
// writes outside the CSS (images, icons, the page's theme colour, the web app
// manifest).
export async function readTokenColours(): Promise<
  (theme: Theme, name: string) => string
> {
  const blocks = joinThemeBlocks(
    themeBlocks(tokens, "tokens.css"),
    themeBlocks(accentStylesheet(settings.accent, tokens), "the accent"),
  );
  return (theme, name) =>
    colourIn(blocks[theme], theme, name, "tokens.css or the accent");
}
