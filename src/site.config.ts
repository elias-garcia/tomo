import type { Accent } from "./lib/accent.ts";

// Options about the site itself, not facts about the author (those are the
// profile, in src/content/profile.yaml).
export const site = {
  // The site's address: every absolute address the site publishes uses it.
  url: "https://tomo-theme.vercel.app",
  // Off, search, its button and ⌘K are left out of the build.
  search: true,
  // A Tailwind palette for the accent colour, the logo and the icons; see README.
  accent: "indigo",
  // A Google Fonts family, for the pages, the CV and the share images; see
  // README. It needs weights 400 to 600, upright and italic.
  font: "Inter",
  // The language dates and other values are formatted in, and the pages'
  // `lang`: a BCP 47 tag, like "en-US" or "es".
  locale: "en-US",
  // Vercel Web Analytics, only for a site deployed to Vercel; see README.
  analytics: false,
} satisfies {
  url: string;
  search: boolean;
  accent: Accent;
  font: string;
  locale: string;
  analytics: boolean;
};
