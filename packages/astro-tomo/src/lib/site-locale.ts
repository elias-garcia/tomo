import { settings } from "virtual:astro-tomo/settings";

// The site's locale, which the integration checked. Everything that writes
// it, like `lang`, takes it from here.
export const siteLocale = settings.locale;
