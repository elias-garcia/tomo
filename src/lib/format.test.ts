import assert from "node:assert/strict";
import { test } from "node:test";
import { formatEntryDate, formatEntryRange, hyphenated } from "./format.ts";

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
