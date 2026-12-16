import type { Accent } from "./accent.ts";

// The theme's options, set where a site adds the integration in its
// astro.config.ts. Facts about the author are the profile's
// (src/content/profile.yaml), and the site's address is Astro's `site`.
export type Settings = {
  // Off, search, its button and ⌘K are left out of the build.
  search: boolean;
  // A Tailwind palette for the accent colour, the logo and the icons.
  accent: Accent;
  // A Google Fonts family, for the pages, the CV and the share images. It
  // needs weights 400 to 600, upright and italic.
  font: string;
  // The language dates and other values are formatted in, and the pages'
  // `lang`: a BCP 47 tag, like "en-US" or "es".
  locale: string;
};
