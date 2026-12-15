import { site } from "../site.config.ts";

// A locale setting, checked. A malformed tag would stop the build with no
// pointer to the setting, and one Intl has no data for would be formatted in
// another language than the page's `lang` says.
export function checkLocale(tag: string): string {
  if (
    !wellFormed(tag) ||
    Intl.DateTimeFormat.supportedLocalesOf(tag).length === 0
  ) {
    throw new Error(
      `Set \`locale\` in src/site.config.ts to a BCP 47 language tag the build can format dates in, like "en-US" or "es", not "${tag}".`,
    );
  }
  return tag;
}

function wellFormed(tag: string): boolean {
  try {
    Intl.getCanonicalLocales(tag);
    return true;
  } catch {
    return false;
  }
}

// The site's locale, checked once for the whole build. Everything that
// writes it, like `lang`, takes it from here.
export const siteLocale = checkLocale(site.locale);
