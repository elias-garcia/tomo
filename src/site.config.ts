import type { Accent } from "./lib/accent.ts";

// Options about the site itself, not facts about the author (those are the
// profile, in src/content/profile.yaml).
export const site = {
  // The site's address: every absolute address the site publishes uses it.
  url: "https://example.com",
  // Off, search, its button and ⌘K are left out of the build.
  search: true,
  // A Tailwind palette for tokens.css, the logo and the icons; see README.
  accent: "indigo",
  // The language dates and other values are formatted in, and the pages'
  // `lang`: a BCP 47 tag, like "en-US" or "es".
  locale: "en-US",
  // Vercel Web Analytics, for a site deployed to Vercel with it enabled
  // there. Only Vercel serves its script: on, every other build requests a
  // missing file (npm run dev, astro preview, CI's checks).
  analytics: false,
} satisfies {
  url: string;
  search: boolean;
  accent: Accent;
  locale: string;
  analytics: boolean;
};
