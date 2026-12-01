import { readFile, writeFile } from "node:fs/promises";
import { accents, accentValues, type AccentValue } from "../src/lib/accent.ts";
import { colourIn, themeBlocks, tokensPath } from "../src/lib/tokens.ts";
import { site } from "../src/site.config.ts";

// Writes the accent palette's values (site.config.ts, DESIGN.md §2.1) into
// tokens.css, in the light and the dark block. Runs before every build, so
// the file can't keep an accent the setting no longer names.

// Each token's line is `--token: #hex; /* palette-step…`: the value and the
// palette and step in its comment change, the rest of the comment stays.
function write(block: string, values: AccentValue[]): string {
  return values.reduce((text, { token, step, hex }) => {
    const line = new RegExp(`(--${token}: )#[0-9a-f]{6}(; /\\* )[a-z]+-\\d+`);
    if (!line.test(text)) {
      throw new Error(`No --${token} line to write in ${tokensPath}.`);
    }
    return text.replace(line, `$1${hex}$2${site.accent}-${step}`);
  }, block);
}

// The build runs this before type-checking, so a misspelt name stops here.
if (!accents.includes(site.accent)) {
  throw new Error(
    `site.config.ts: "${site.accent}" isn't one of Tailwind's colour palettes (${accents.join(", ")}).`,
  );
}

const tokens = await readFile(tokensPath, "utf8");
const blocks = themeBlocks(tokens);
const values = accentValues(site.accent, {
  bg: colourIn(blocks.light, "light", "bg"),
  surface: colourIn(blocks.light, "light", "surface"),
});
const written =
  write(blocks.light, values.light) + write(blocks.dark, values.dark);
if (written !== tokens) {
  await writeFile(tokensPath, written);
}
console.log(`Wrote the ${site.accent} accent into ${tokensPath}.`);
