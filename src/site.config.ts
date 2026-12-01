import type { Accent } from "./lib/accent.ts";

// Options about the site itself, not facts about the author (those are the
// profile, in src/content/site.yaml). DESIGN.md §8, Site settings.
export const site = {
  // The search dialog, its header button and ⌘K / Ctrl+K. Off, the whole
  // feature is left out of the build.
  search: true,
  // The accent palette, one of Tailwind's 17 colour palettes (DESIGN.md
  // §2.1). `npm run accent` writes its values into tokens.css; the logo
  // and the icons follow it.
  accent: "indigo",
} satisfies { search: boolean; accent: Accent };
