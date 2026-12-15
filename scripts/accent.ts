import { readFile, writeFile } from "node:fs/promises";
import { accents, accentValues, type AccentValue } from "../src/lib/accent.ts";
import {
  accentPath,
  colourIn,
  themeBlocks,
  tokensPath,
} from "../src/lib/tokens.ts";
import { site } from "../src/site.config.ts";

// Writes the accent palette's values (site.config.ts) to accent.css, which
// tokens.css imports. Runs before `npm run dev` and every build, so the file
// can't keep an accent the setting no longer names.

function declarations(values: AccentValue[], indent: string): string {
  return values
    .map(
      ({ token, step, hex }) =>
        `${indent}--${token}: ${hex}; /* ${site.accent}-${step} */`,
    )
    .join("\n");
}

// The build runs this before type-checking, so a misspelt name stops here.
if (!accents.includes(site.accent)) {
  throw new Error(
    `site.config.ts: "${site.accent}" isn't one of Tailwind's colour palettes (${accents.join(", ")}).`,
  );
}

const light = themeBlocks(await readFile(tokensPath, "utf8"), tokensPath).light;
const values = accentValues(site.accent, {
  bg: colourIn(light, "light", "bg", tokensPath),
  surface: colourIn(light, "light", "surface", tokensPath),
});

// The selectors are tokens.css's own, so tokens.css's forced colours, which
// come after this file, still win.
const css = `/* Written by \`npm run generate:accent\` from the \`accent\` setting in
   src/site.config.ts: change the setting, never this file. */

:root {
${declarations(values.light, "  ")}
}

@media (prefers-color-scheme: dark) {
  :root:where(:not([data-palette="light"])) {
${declarations(values.dark, "    ")}
  }
}
`;

// Left alone when nothing changed, so a running dev server doesn't reload.
const current = await readFile(accentPath, "utf8").catch((error: unknown) => {
  if (error instanceof Error && "code" in error && error.code === "ENOENT") {
    return undefined;
  }
  throw error;
});
if (current !== css) {
  await writeFile(accentPath, css);
}
console.log(`Wrote the ${site.accent} accent into ${accentPath}.`);
