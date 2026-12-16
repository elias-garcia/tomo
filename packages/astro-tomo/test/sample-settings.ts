import type { Settings } from "../src/lib/settings.ts";

// The settings the unit tests run with: a copy of the options in the
// starter's astro.config.ts, which changes there don't reach.
export const settings: Settings = {
  search: true,
  accent: "indigo",
  font: "Inter",
  locale: "en-US",
};
