import assert from "node:assert/strict";
import { test } from "node:test";
import {
  compareCodeUnits,
  formatEntryDate,
  formatEntryRange,
  hyphenated,
  localeFormat,
  openGraphLocale,
} from "./format.ts";

test("hyphenated drops accents and makes each run of other characters a hyphen", () => {
  assert.equal(hyphenated("Zoë Müller-Smith"), "Zoe-Muller-Smith");
  assert.equal(hyphenated("  Ana  Núñez Peña "), "Ana-Nunez-Pena");
  assert.equal(hyphenated("Seán O'Brien-Smith"), "Sean-O-Brien-Smith");
  assert.equal(hyphenated("UI/UX"), "UI-UX");
  assert.equal(hyphenated("Ada"), "Ada");
});

test("formatEntryDate shows a year alone, and a month with its year", () => {
  assert.equal(formatEntryDate("2026"), "2026");
  assert.equal(formatEntryDate("2024-01"), "Jan 2024");
  assert.equal(formatEntryDate("2023-12"), "Dec 2023");
});

test("formatEntryRange ends an open range with the word given", () => {
  assert.equal(
    formatEntryRange({ start: "2020", end: "2024" }, "Now"),
    "2020 – 2024",
  );
  assert.equal(
    formatEntryRange({ start: "2024", end: "now" }, "Now"),
    "2024 – Now",
  );
  assert.equal(
    formatEntryRange({ start: "2023-07", end: "2024-01" }, "Now"),
    "Jul 2023 – Jan 2024",
  );
});

test("localeFormat formats dates, counts and names in the locale given", () => {
  const spanish = localeFormat("es-ES");
  const date = new Date("2024-03-05T00:00:00Z");
  assert.equal(spanish.formatLongDate(date), "5 de marzo de 2024");
  assert.equal(spanish.formatMediumDate(date), "5 mar 2024");
  assert.equal(spanish.formatMonthDay(date), "5 mar");
  assert.equal(spanish.formatMonthYear(date), "mar 2024");
  assert.equal(
    spanish.formatEntryRange({ start: "2023-07", end: "now" }, "Ahora"),
    "jul 2023 – Ahora",
  );
  assert.equal(spanish.formatCountry("DE"), "Alemania");
  assert.equal(
    spanish.formatAlternatives(["PDF", "Markdown"]),
    "PDF o Markdown",
  );
  assert.equal(spanish.formatFileSize(12_400), "12 KB");

  const german = localeFormat("de-DE");
  assert.equal(german.formatLongDate(date), "5. März 2024");
  assert.equal(german.formatMonthYear(date), "März 2024");

  const japanese = localeFormat("ja");
  assert.equal(
    japanese.formatEntryRange({ start: "2023-07", end: "2024" }, "現在"),
    "2023年7月 – 2024年",
  );
});

test("localeFormat picks a count's template by the locale's plural rules", () => {
  const templates = { one: "{count} entrada", other: "{count} entradas" };
  assert.equal(localeFormat("es").formatCount(1, templates), "1 entrada");
  assert.equal(localeFormat("es").formatCount(0, templates), "0 entradas");
  assert.equal(localeFormat("fr").formatCount(0, templates), "0 entrada");
});

test("localeFormat writes dates in the Gregorian calendar, whatever the locale's default", () => {
  const date = new Date("2024-03-05T00:00:00Z");
  const persian = localeFormat("fa");
  assert.equal(persian.formatEntryDate("2024"), "۲۰۲۴");
  assert.equal(persian.formatEntryDate("2024-01"), "ژانویه ۲۰۲۴");
  assert.equal(localeFormat("th").formatEntryDate("2024"), "2024");
  assert.equal(
    localeFormat("ja-JP-u-ca-japanese").formatLongDate(date),
    "2024年3月5日",
  );
});

test("localeFormat writes numbers and counts in the locale's digits", () => {
  const egyptian = localeFormat("ar-EG");
  const templates = { one: "{count} منشور", other: "{count} منشورات" };
  assert.equal(egyptian.formatCount(3, templates), "٣ منشورات");
  assert.equal(egyptian.formatNumber(12), "١٢");
});

test("formatFileSize capitalizes only the Latin kB", () => {
  assert.equal(localeFormat("en-US").formatFileSize(12_400), "12 KB");
  assert.match(localeFormat("fr").formatFileSize(12_400), /^12\sko$/);
});

test("compareCodeUnits sorts the same in every language", () => {
  assert.deepEqual(["z", "aa", "Z"].sort(compareCodeUnits), ["Z", "aa", "z"]);
  assert.ok(compareCodeUnits("2024-01", "2024") > 0);
});

test("openGraphLocale writes language_TERRITORY", () => {
  assert.equal(openGraphLocale("en-US"), "en_US");
  assert.equal(openGraphLocale("pt-BR"), "pt_BR");
  assert.equal(openGraphLocale("fr"), "fr_FR");
  assert.equal(openGraphLocale("es-419"), "es_ES");
  assert.equal(openGraphLocale("eo"), "eo");
});
