import { satteri } from "@astrojs/markdown-satteri";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { transformerNotationHighlight } from "@shikijs/transformers";
import { defineConfig, fontProviders } from "astro/config";
import { mdastEntryDescriptionPlugin } from "./src/lib/mdast-entry-description.ts";
import { mdastReadingTimePlugin } from "./src/lib/mdast-reading-time.ts";
import { accentMinimal } from "./src/lib/shiki-theme.ts";

export default defineConfig({
  site: "https://example.com",
  trailingSlash: "never",
  build: {
    format: "file",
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
  // Hovering or focusing a link to another page of the site loads it ahead
  // of the click. Downloads and links that open in a new tab opt out.
  prefetch: { prefetchAll: true },
  // Inline code in <head> goes through InlineCode, which adds its hash to the
  // page's policy. The policy is a <meta>, which covers only what follows it,
  // and Astro puts it after the <head> the layout writes: that code isn't
  // covered until the policy is sent as a header. Headers a <meta> can't carry
  // are in vercel.json.
  security: {
    csp: {
      directives: [
        "default-src 'self'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ],
      // Stylesheets and <style> elements: the site's own. Style attributes
      // are allowed, for the code blocks' inline colours (Shiki).
      styleDirective: {
        resources: [
          { resource: "'self'", kind: "element" },
          { resource: "'unsafe-inline'", kind: "attribute" },
        ],
      },
    },
  },
  integrations: [
    mdx(),
    sitemap({
      // The 404 page is served for missing addresses, not found by crawling.
      filter: (page) => new URL(page).pathname !== "/404",
      namespaces: { news: false, xhtml: false, image: false, video: false },
    }),
  ],
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Inter",
      cssVariable: "--font-sans",
      weights: ["400 600"],
      // The base layout preloads only the upright font: a browser downloads
      // the italic only for a page that has italic text.
      styles: ["normal", "italic"],
      fallbacks: ["ui-sans-serif", "system-ui", "sans-serif"],
      // `fallback`, not `swap`: a cached font (moving between pages) draws
      // without the fallback's shift, and a first visit still gets it.
      display: "fallback",
    },
  ],
});
