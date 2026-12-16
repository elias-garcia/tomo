import { createHash } from "node:crypto";
import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { transformerNotationHighlight } from "@shikijs/transformers";
import { defineConfig, envField, fontProviders } from "astro/config";
import { accentFile } from "./src/lib/accent-file.ts";
import {
  arrivalScript,
  searchShortcutScript,
  viewTransitionStyle,
  writingInPlaceScript,
} from "./src/lib/inline-code.ts";
import { mdastEntryDescriptionPlugin } from "./src/lib/mdast-entry-description.ts";
import { mdastReadingTimePlugin } from "./src/lib/mdast-reading-time.ts";
import { cvPrintRoute } from "./src/lib/cv-print-route.ts";
import { accentMinimal } from "./src/lib/shiki-theme.ts";
import { siteAddress } from "./src/lib/site-address.ts";
import { site } from "./src/site.config.ts";

// The site's font, which both families below draw from.
const siteFont = {
  provider: fontProviders.google(),
  name: site.font,
  fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
};

export default defineConfig({
  site: siteAddress(site.url),
  trailingSlash: "never",
  build: {
    format: "file",
    // The CSS is small and all of it is needed for the first paint. Pages no
    // longer share a cached stylesheet; prefetching fetches the next one.
    inlineStylesheets: "always",
  },
  markdown: {
    processor: satteri({
      mdastPlugins: [mdastReadingTimePlugin, mdastEntryDescriptionPlugin],
      features: {
        smartPunctuation: { quotes: false, dashes: true, ellipses: true },
        // A note's back link is named by its reference alone ("1", "1-2"):
        // the post copy words it (footnoteBack in post.yaml).
        gfm: { footnotes: { backLabel: "{reference}" } },
      },
    }),
    shikiConfig: {
      theme: accentMinimal,
      transformers: [transformerNotationHighlight()],
    },
  },
  // Markdown images get a responsive srcset, with sizes from their own
  // dimensions; components set their own.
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
  // Hovering or focusing a link to another page of the site loads it ahead
  // of the click. Downloads and links that open in a new tab opt out.
  prefetch: { prefetchAll: true },
  // The policy is a <meta>, which covers only what follows it. Astro puts it
  // after the <head> the layout writes and before its own styles and scripts,
  // which it hashes: so scripts that must run before the first render are
  // head-inline scripts (below), never inline in the layout. Astro has no such
  // stage for styles, so the layout's one inline style is hashed here: allowed
  // wherever the <meta> ends up. Headers a <meta> can't carry are in
  // vercel.json.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
      // <style> elements by their hash, and the site's own stylesheets (none
      // while the CSS is inline: 'self' is Astro's default all the same).
      // Style attributes are allowed, for the code blocks' inline colours
      // (Shiki).
      styleDirective: {
        resources: [
          { resource: "'self'", kind: "element" },
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
        hashes: [
          {
            hash: `sha256-${createHash("sha256").update(viewTransitionStyle).digest("base64")}` as const,
            kind: "element",
          },
        ],
      },
    },
  },
  integrations: [
    accentFile(),
    cvPrintRoute((command) => command === "dev"),
    {
      // Scripts that run before the first render, in this order: the Writing
      // script reads what the arrival script sets.
      name: "head-scripts",
      hooks: {
        "astro:config:setup": ({ injectScript }) => {
          if (site.search) {
            injectScript("head-inline", searchShortcutScript);
          }
          injectScript("head-inline", arrivalScript);
          injectScript("head-inline", writingInPlaceScript);
        },
      },
    },
    mdx(),
    sitemap({
      // The 404 page is served for missing addresses, not found by crawling.
      filter: (page) => new URL(page).pathname !== "/404",
      namespaces: { news: false, xhtml: false, image: false, video: false },
    }),
  ],
  fonts: [
    {
      ...siteFont,
      cssVariable: "--font-sans",
      // Each weight, not a range: Google gives a family without a variable
      // font only the range's ends. A variable font's weights share its file.
      weights: [400, 500, 600],
      // Extended Latin too, so names like "Łukasz" are drawn in the font, as
      // on the share images.
      subsets: ["latin", "latin-ext"],
      // The base layout preloads only the upright Latin 400 file, which a
      // variable font's other weights share: a browser downloads the rest,
      // the italic and the extended Latin only for a page that uses them
      // (their unicode-range).
      styles: ["normal", "italic"],
      // `fallback`, not `swap`: a cached font (moving between pages) draws
      // without the fallback's shift, and a first visit still gets it.
      display: "fallback",
    },
    {
      // The same font as static TrueType files, one per weight, for the CV's
      // print page and the share images: Chromium embeds a variable font in a
      // PDF as Type 3, which some parsers read badly, and Satori reads no
      // woff2. Google sends each weight whole, every subset in one file.
      ...siteFont,
      cssVariable: "--font-static",
      weights: [400, 500, 600],
      styles: ["normal"],
      formats: ["ttf"],
      // No size-matched local fallback (Arial) first: a character the font
      // lacks falls to the system font, and where Chromium embeds that one as
      // Type 3 (a variable font, like macOS's), the CV's print check fails. A
      // static TrueType system font, as on most Linux machines, passes it.
      optimizedFallbacks: false,
    },
  ],
});
