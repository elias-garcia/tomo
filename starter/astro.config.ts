import { defineConfig } from "astro/config";
import tomo from "astro-tomo";

export default defineConfig({
  // The site's address, an https:// address with no path: every absolute
  // address the site publishes uses it.
  site: "https://tomo-theme.vercel.app",
  integrations: [
    tomo({
      // Off, search, its button and ⌘K are left out of the build.
      search: true,
      // A Tailwind palette for the accent colour, the logo and the icons.
      accent: "indigo",
      // A Google Fonts family, for the pages, the CV and the share images. It
      // needs weights 400 to 600, upright and italic.
      font: "Inter",
      // The language dates and other values are formatted in, and the pages'
      // `lang`: a BCP 47 tag, like "en-US" or "es".
      locale: "en-US",
    }),
  ],
});
