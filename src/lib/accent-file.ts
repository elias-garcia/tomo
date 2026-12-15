import { readFile, writeFile } from "node:fs/promises";
import type { AstroIntegration } from "astro";
import { site } from "../site.config.ts";
import { accents, accentValues, type AccentValue } from "./accent.ts";
import {
  accentPath,
  colourIn,
  darkRoot,
  darkStart,
  themeBlocks,
  tokensPath,
} from "./tokens.ts";

// Writes the accent palette's values (site.config.ts) to accent.css, which
// tokens.css imports.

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
// come after this file, still win.
export function accentCss(
  accent: string,
  values: { light: AccentValue[]; dark: AccentValue[] },
): string {
  return `/* Written from the \`accent\` setting in src/site.config.ts: change the
   setting, never this file. */

:root {
${declarations(accent, values.light, "  ")}
}

${darkStart} {
  ${darkRoot} {
${declarations(accent, values.dark, "    ")}
  }
}
`;
}

async function readIfPresent(path: string): Promise<string | undefined> {
  return readFile(path, "utf8").catch((error: unknown) => {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  });
}

export async function writeIfChanged(
  path: string,
  content: string,
): Promise<boolean> {
  if ((await readIfPresent(path)) === content) {
    return false;
  }
  await writeFile(path, content);
  return true;
}

export async function writeAccentFile(): Promise<boolean> {
  // Runs before the type check (astro check's sync), so a misspelt name in
  // the build, or in the dev server's restart, stops here.
  if (!accents.includes(site.accent)) {
    throw new Error(
      `site.config.ts: "${site.accent}" isn't one of Tailwind's colour palettes (${accents.join(", ")}).`,
    );
  }

  const tokens = await readFile(tokensPath, "utf8");
  const light = themeBlocks(tokens, tokensPath).light;
  const css = accentCss(
    site.accent,
    accentValues(site.accent, {
      bg: colourIn(light, "light", "bg", tokensPath),
      surface: colourIn(light, "light", "surface", tokensPath),
    }),
  );
  // Left alone when nothing changed, so a running dev server doesn't reload.
  return writeIfChanged(accentPath, css);
}

export function accentFileMessage(written: boolean): string {
  return written
    ? `Wrote the ${site.accent} accent into ${accentPath}.`
    : `${accentPath} already has the ${site.accent} accent.`;
}

// Astro runs this hook on every build and every start of the dev server, and
// restarts the server when site.config.ts changes, so accent.css always
// follows the setting, however Astro is run. A preview serves dist/ as built,
// so it leaves the source file alone.
export function accentFile(): AstroIntegration {
  return {
    name: "accent-file",
    hooks: {
      "astro:config:setup": async ({
        addWatchFile,
        command,
        config,
        logger,
      }) => {
        if (command === "preview") {
          return;
        }
        addWatchFile(new URL("src/site.config.ts", config.root));
        logger.info(accentFileMessage(await writeAccentFile()));
      },
    },
  };
}
