import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { sep } from "node:path";
import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { transformerNotationHighlight } from "@shikijs/transformers";
import type { AstroIntegration } from "astro";
import { envField, fontProviders } from "astro/config";
import { accentStylesheet } from "./src/lib/accent-stylesheet.ts";
import { checkLocale } from "./src/lib/check-locale.ts";
import {
  contentFolderPath,
  optionalFolders,
} from "./src/lib/content-folders.ts";
import {
  printBuildVariable,
  printCv,
  isInPrintsFolder,
  removePrint,
} from "./src/lib/cv-pdf.ts";
import {
  arrivalScript,
  searchShortcutScript,
  viewTransitionStyle,
  writingInPlaceScript,
} from "./src/lib/inline-code.ts";
import { fetchLinkPreviews } from "./src/lib/link-previews-fetch.ts";
import { mdastEntryDescriptionPlugin } from "./src/lib/mdast-entry-description.ts";
import { mdastReadingTimePlugin } from "./src/lib/mdast-reading-time.ts";
import { pagePattern } from "./src/lib/page-pattern.ts";
import { routes } from "./src/lib/routes.ts";
import type { Settings } from "./src/lib/settings.ts";
import { accentMinimal } from "./src/lib/shiki-theme.ts";
import { siteAddress } from "./src/lib/site-address.ts";

const pagesFolder = new URL("./src/pages/", import.meta.url);
const tokensFile = new URL("./src/styles/tokens.css", import.meta.url);

// The modules the theme's code imports (virtual.d.ts).
const settingsModule = "virtual:astro-tomo/settings";
const accentModule = "virtual:astro-tomo/accent.css";
const cvPdfModule = "virtual:astro-tomo/cv-pdf";
const contentFoldersModule = "virtual:astro-tomo/content-folders";
const resolved = (id: string) => `\0${id}`;

// Each page in src/pages/, at the address its file has.
async function pages(): Promise<{ pattern: string; entrypoint: URL }[]> {
  const files = await readdir(pagesFolder, { recursive: true });
  return files.flatMap((file) => {
    const segments = file.split(sep);
    const pattern = pagePattern(segments);
    return pattern === undefined
      ? []
      : [{ pattern, entrypoint: new URL(segments.join("/"), pagesFolder) }];
  });
}

export default function tomo(settings: Settings): AstroIntegration {
  // The site's font, which both families below draw from.
  const siteFont = {
    provider: fontProviders.google(),
    name: settings.font,
    fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
  };
  let root: URL | undefined;
  let cvPdfPath: string | undefined;

  return {
    name: "astro-tomo",
    hooks: {
      "astro:config:setup": async ({
        command,
        config,
        injectRoute,
        injectScript,
        logger,
        updateConfig,
      }) => {
        root = config.root;
        // Checked before anything else runs, so a mistake stops here.
        const site = siteAddress(config.site);
        checkLocale(settings.locale);
        const accent = accentStylesheet(
          settings.accent,
          await readFile(tokensFile, "utf8"),
        );
        // This is the CV's print build (src/lib/cv-pdf.ts), which builds the
        // site with the print page added.
        const isPrintBuild = process.env[printBuildVariable] === "true";

        if (command === "build" && !isPrintBuild) {
          // Before Astro loads the content, which reads what this saves.
          await fetchLinkPreviews(config.root, logger.fork("link-previews"));
        }
        if ((command === "build" && !isPrintBuild) || command === "dev") {
          cvPdfPath = await printCv({
            root: config.root,
            strict: command === "build",
            logger: logger.fork("cv"),
          });
          injectRoute({
            pattern: routes.cvPdf,
            entrypoint: new URL("./src/cv/pdf.ts", import.meta.url),
          });
        }
        if (command === "dev" || isPrintBuild) {
          injectRoute({
            pattern: routes.cvPrint,
            entrypoint: new URL("./src/cv/print.astro", import.meta.url),
          });
        }
        for (const page of await pages()) {
          injectRoute(page);
        }

        // Scripts that run before the first render, in this order: the
        // Writing script reads what the arrival script sets.
        if (settings.search) {
          injectScript("head-inline", searchShortcutScript);
        }
        injectScript("head-inline", arrivalScript);
        injectScript("head-inline", writingInPlaceScript);

        // Read when Astro starts: a folder made while the dev server runs
        // shows after it restarts.
        const contentFolders = optionalFolders.filter((folder) =>
          existsSync(new URL(contentFolderPath(folder), config.root)),
        );

        const modules = new Map([
          [
            settingsModule,
            `export const settings = ${JSON.stringify(settings)};`,
          ],
          [accentModule, accent],
          [
            cvPdfModule,
            `export const cvPdfPath = ${cvPdfPath === undefined ? "undefined" : JSON.stringify(cvPdfPath)};`,
          ],
          [
            contentFoldersModule,
            `export const contentFolders = ${JSON.stringify(contentFolders)};`,
          ],
        ]);

        updateConfig({
          site,
          trailingSlash: "never",
          build: {
            format: "file",
            // The CSS is small and all of it is needed for the first paint.
            // Pages no longer share a cached stylesheet; prefetching fetches
            // the next one.
            inlineStylesheets: "always",
          },
          markdown: {
            processor: satteri({
              mdastPlugins: [
                mdastReadingTimePlugin,
                mdastEntryDescriptionPlugin,
              ],
              features: {
                smartPunctuation: {
                  quotes: false,
                  dashes: true,
                  ellipses: true,
                },
                // A note's back link is named by its reference alone ("1",
                // "1-2"): the post copy words it (footnoteBack in post.yaml).
                gfm: { footnotes: { backLabel: "{reference}" } },
              },
            }),
            shikiConfig: {
              theme: accentMinimal,
              transformers: [transformerNotationHighlight()],
            },
          },
          // Markdown images get a responsive srcset, with sizes from their
          // own dimensions; components set their own.
          image: {
            layout: "constrained",
            responsiveStyles: true,
          },
          env: {
            schema: {
              // Vercel Web Analytics, read when the site is built; see README.
              ENABLE_VERCEL_ANALYTICS: envField.boolean({
                context: "server",
                access: "public",
                default: false,
              }),
            },
          },
          // Hovering or focusing a link to another page of the site loads it
          // ahead of the click. Downloads and links that open in a new tab
          // opt out.
          prefetch: { prefetchAll: true },
          // The policy is a <meta>, which covers only what follows it. Astro
          // puts it after the <head> the layout writes and before its own
          // styles and scripts, which it hashes: so scripts that must run
          // before the first render are head-inline scripts (above), never
          // inline in the layout. Astro has no such stage for styles, so the
          // layout's one inline style is hashed here: allowed wherever the
          // <meta> ends up. Headers a <meta> can't carry are in the site's
          // vercel.json.
          security: {
            csp: {
              // Astro's default, set all the same: a policy an integration
              // adds has none until it's given.
              algorithm: "SHA-256",
              directives: [
                "default-src 'self'",
                "object-src 'none'",
                "base-uri 'none'",
                "form-action 'none'",
              ],
              // <style> elements by their hash, and the site's own
              // stylesheets (none while the CSS is inline: 'self' is Astro's
              // default all the same). Style attributes are allowed, for the
              // code blocks' inline colours (Shiki).
              styleDirective: {
                resources: [
                  { resource: "'self'", kind: "element" },
                  { resource: "'unsafe-inline'", kind: "attribute" },
                ],
                hashes: [
                  {
                    hash: `sha256-${createHash("sha256").update(viewTransitionStyle).digest("base64")}`,
                    kind: "element",
                  },
                ],
              },
            },
          },
          integrations: [
            mdx(),
            sitemap({
              // The 404 page is served for missing addresses, not found by
              // crawling.
              filter: (page) => new URL(page).pathname !== "/404",
              namespaces: {
                news: false,
                xhtml: false,
                image: false,
                video: false,
              },
            }),
          ],
          fonts: [
            {
              ...siteFont,
              cssVariable: "--font-sans",
              // Each weight, not a range: Google gives a family without a
              // variable font only the range's ends. A variable font's
              // weights share its file.
              weights: [400, 500, 600],
              // Extended Latin too, so names like "Łukasz" are drawn in the
              // font, as on the share images.
              subsets: ["latin", "latin-ext"],
              // The base layout preloads only the upright Latin 400 file,
              // which a variable font's other weights share: a browser
              // downloads the rest, the italic and the extended Latin only
              // for a page that uses them (their unicode-range).
              styles: ["normal", "italic"],
              // `fallback`, not `swap`: a cached font (moving between pages)
              // draws without the fallback's shift, and a first visit still
              // gets it.
              display: "fallback",
            },
            {
              // The same font as static TrueType files, one per weight, for
              // the CV's print page and the share images: Chromium embeds a
              // variable font in a PDF as Type 3, which some parsers read
              // badly, and Satori reads no woff2. Google sends each weight
              // whole, every subset in one file.
              ...siteFont,
              cssVariable: "--font-static",
              weights: [400, 500, 600],
              styles: ["normal"],
              formats: ["ttf"],
              // No size-matched local fallback (Arial) first: a character the
              // font lacks falls to the system font, and where Chromium
              // embeds that one as Type 3 (a variable font, like macOS's),
              // the CV's print check fails. A static TrueType system font, as
              // on most Linux machines, passes it.
              optimizedFallbacks: false,
            },
          ],
          vite: {
            plugins: [
              {
                name: "astro-tomo",
                resolveId: (id: string) =>
                  modules.has(id) ? resolved(id) : undefined,
                load: (id: string) =>
                  [...modules].find(([name]) => resolved(name) === id)?.[1],
              },
            ],
            // The print's folder changes while the dev server runs; nothing
            // in it is the site's.
            server: {
              watch: {
                ignored: [
                  (path: string) => isInPrintsFolder(config.root, path),
                ],
              },
            },
          },
        });
      },
      "astro:build:done": async () => {
        if (root !== undefined) {
          await removePrint(root);
        }
      },
      "astro:server:done": async () => {
        if (root !== undefined) {
          await removePrint(root);
        }
      },
    },
  };
}
