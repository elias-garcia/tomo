import type { Loader } from "astro/loaders";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { isRecord } from "./guards.ts";
import { watcherPath } from "./watcher-path.ts";

// The interface's text: the theme's own in src/interface/, and a site's file
// of the same name in its src/content/interface/, which replaces only the keys
// it sets.
const themeFolder = new URL("../interface/", import.meta.url);
const siteFolder = "src/content/interface";

// The site's keys over the theme's, at any depth. A key the theme doesn't
// have is a mistake, most likely a typo, so it stops the build.
export function overrideText(
  theme: Record<string, unknown>,
  site: Record<string, unknown>,
  file: string,
  path: readonly string[] = [],
): Record<string, unknown> {
  const text = { ...theme };
  for (const [key, value] of Object.entries(site)) {
    const keyPath = [...path, key];
    if (!Object.hasOwn(theme, key)) {
      throw new Error(
        `${file} sets \`${keyPath.join(".")}\`, which the theme's text doesn't have.`,
      );
    }
    const themeValue = theme[key];
    text[key] =
      isPlainObject(themeValue) && isPlainObject(value)
        ? overrideText(themeValue, value, file, keyPath)
        : value;
  }
  return text;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && !Array.isArray(value);
}

export function parseText(
  source: string,
  name: string,
): Record<string, unknown> {
  let data: unknown;
  try {
    data = parse(source);
  } catch (error) {
    throw new Error(
      `${name} isn't valid YAML: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
  // An empty file sets nothing.
  if (data === null) {
    return {};
  }
  if (!isPlainObject(data)) {
    throw new Error(`${name} isn't a map of keys to text.`);
  }
  return data;
}

async function readText(file: string, name: string) {
  return parseText(await readFile(file, "utf8"), name);
}

// One part of the interface, as one entry with the part's name as its id.
export function interfaceText(name: string) {
  const fileName = `${name}.yaml`;
  const sitePath = `${siteFolder}/${fileName}`;
  return {
    name: "interface-text",
    load: async ({ config, logger, parseData, store, watcher }) => {
      const themeFile = fileURLToPath(new URL(fileName, themeFolder));
      const siteFile = fileURLToPath(new URL(sitePath, config.root));
      const sync = async () => {
        const theme = await readText(themeFile, `The theme's ${fileName}`);
        const hasSiteFile = existsSync(siteFile);
        const data = hasSiteFile
          ? overrideText(theme, await readText(siteFile, sitePath), sitePath)
          : theme;
        const parsed = await parseData({
          id: name,
          data,
          ...(hasSiteFile && { filePath: sitePath }),
        });
        store.clear();
        store.set({ id: name, data: parsed });
      };
      // One after another, the first sync included, so an older read never
      // finishes last.
      let syncing = Promise.resolve();
      if (watcher) {
        // The theme's text is outside the site, so the watcher doesn't see it
        // on its own.
        watcher.add(themeFile);
        const watched = new Set(
          [themeFile, siteFile].map((file) => watcherPath(file)),
        );
        const resync = (changedPath: string) => {
          if (!watched.has(watcherPath(changedPath))) {
            return;
          }
          syncing = syncing.then(async () => {
            logger.info(`Reloading the text of ${fileName}`);
            try {
              await sync();
            } catch (error) {
              logger.error(
                error instanceof Error ? error.message : String(error),
              );
            }
          });
        };
        // Listening before the first sync, so fixing a file that was broken
        // when the server started still reloads it.
        watcher.on("add", resync);
        watcher.on("change", resync);
        watcher.on("unlink", resync);
      }
      const firstSync = sync();
      // A reload waits for the first sync whether it worked or not; the await
      // below reports its error.
      syncing = firstSync.catch(() => undefined);
      await firstSync;
    },
  } satisfies Loader;
}
