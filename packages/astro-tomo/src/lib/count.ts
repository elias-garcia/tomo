import { fill } from "./template.ts";

// Numbers and counts in the locale given, for the build and for scripts in
// the browser, which pass the page's `lang`.
export function countFormat(locale: string) {
  const numbers = new Intl.NumberFormat(locale);
  const plural = new Intl.PluralRules(locale);

  return {
    // In the locale's digits: "3", or "٣" in Egyptian Arabic.
    formatNumber(value: number): string {
      return numbers.format(value);
    },

    // A count in words, from a content file's templates: "{count} posts".
    formatCount(
      count: number,
      templates: { readonly one: string; readonly other: string },
    ): string {
      const template =
        plural.select(count) === "one" ? templates.one : templates.other;
      return fill(template, { count: numbers.format(count) });
    },
  };
}
