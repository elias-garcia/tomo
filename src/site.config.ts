import type { Accent } from "./lib/accent.ts";

// Options about the site itself, not facts about the author (those are the
// profile, in src/content/profile.yaml).
export const site = {
  // The site's address: every absolute address the site publishes uses it.
  url: "https://example.com",
  // Off, search, its button and ⌘K are left out of the build.
  search: true,
  // The accent palette, one of Tailwind's 17 colour palettes.
  // `npm run generate:accent` writes its values into tokens.css; the logo and
  // the icons follow it.
  accent: "indigo",
} satisfies { url: string; search: boolean; accent: Accent };
