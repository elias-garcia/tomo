import { countFormat } from "./count.ts";
import { siteLocale } from "./site-locale.ts";

// Text in a fixed order, by UTF-16 code unit as `<` compares it, for what
// must sort the same in every language: entry dates ("2024", "2024-01") and
// saved addresses.
export function compareCodeUnits(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

// Every value the site formats for its language, in the locale given: the
// site's is `locale` in site.config.ts, and the tests try others. Dates are
// in the Gregorian calendar, the content's, whatever the locale's default.
export function localeFormat(locale: string) {
  const collator = new Intl.Collator(locale);

  const year = new Intl.DateTimeFormat(locale, {
    year: "numeric",
    timeZone: "UTC",
    calendar: "gregory",
  });

  const monthYear = new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
    calendar: "gregory",
  });

  // No fallback: an unknown code gives no name, instead of the code itself.
  const regions = new Intl.DisplayNames(locale, {
    type: "region",
    fallback: "none",
  });

  const alternatives = new Intl.ListFormat(locale, { type: "disjunction" });

  const kilobytes = new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "kilobyte",
    maximumFractionDigits: 0,
  });

  const longDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "long",
    timeZone: "UTC",
    calendar: "gregory",
  });

  const mediumDate = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeZone: "UTC",
    calendar: "gregory",
  });

  const monthDay = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
    calendar: "gregory",
  });

  // An entry's date ("2024" or "2024-01") as the site shows it: the year
  // alone, or the month with its year ("Jan 2024").
  function formatEntryDate(value: string): string {
    return /^\d{4}$/.test(value)
      ? year.format(new Date(`${value}-01-01T00:00:00Z`))
      : monthYear.format(new Date(`${value}-01T00:00:00Z`));
  }

  return {
    ...countFormat(locale),

    compareText(a: string, b: string): number {
      return collator.compare(a, b);
    },

    formatCountry(code: string): string {
      const name = regions.of(code);
      if (name === undefined) {
        throw new Error(`No country name for "${code}".`);
      }
      return name;
    },

    // "PDF or Markdown".
    formatAlternatives(items: readonly string[]): string {
      return alternatives.format(items);
    },

    formatMonthDay(date: Date): string {
      return monthDay.format(date);
    },

    formatLongDate(date: Date): string {
      return longDate.format(date);
    },

    formatMediumDate(date: Date): string {
      return mediumDate.format(date);
    },

    formatMonthYear(date: Date): string {
      return monthYear.format(date);
    },

    // "12 KB": the Latin "kB" in capitals, as the design writes it; other
    // languages keep their own unit ("12 ko" in French).
    formatFileSize(bytes: number): string {
      return kilobytes
        .formatToParts(Math.max(1, Math.round(bytes / 1000)))
        .map(({ type, value }) =>
          type === "unit" && value === "kB" ? "KB" : value,
        )
        .join("");
    },

    formatEntryDate,

    // `present` stands in for the end of a range that hasn't ended ("now").
    formatEntryRange(
      { start, end }: { readonly start: string; readonly end: string },
      present: string,
    ): string {
      return `${formatEntryDate(start)} – ${end === "now" ? present : formatEntryDate(end)}`;
    },
  };
}

export const {
  compareText,
  formatCountry,
  formatAlternatives,
  formatMonthDay,
  formatLongDate,
  formatMediumDate,
  formatMonthYear,
  formatNumber,
  formatCount,
  formatFileSize,
  formatEntryDate,
  formatEntryRange,
} = localeFormat(siteLocale);

// The locale as Open Graph writes it, language_TERRITORY, where a territory
// is a country: "en-US" is "en_US", and a language alone or with a wider
// region takes its likeliest country ("fr" is "fr_FR", "es-419" is "es_ES").
// A language with no country of its own, like Esperanto, stays alone ("eo").
export function openGraphLocale(locale: string): string {
  const isCountry = (region: string | undefined): region is string =>
    region !== undefined && /^[A-Z]{2}$/.test(region);
  const { language, region } = new Intl.Locale(locale).maximize();
  const country = isCountry(region)
    ? region
    : new Intl.Locale(language).maximize().region;
  return isCountry(country) ? `${language}_${country}` : language;
}

export function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function isoMonth(date: Date): string {
  return date.toISOString().slice(0, 7);
}

// Text as one word safe in a file name or an address: without accents, and
// each run of anything but letters and digits one hyphen ("Zoë Müller-Smith"
// → "Zoe-Muller-Smith", "UI/UX" → "UI-UX").
export function hyphenated(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-|-$/g, "");
}

// A quote's source as it reads under the quote, on the page and in the
// post's Markdown.
export function quoteSource(source: string): string {
  return `— ${source}`;
}
