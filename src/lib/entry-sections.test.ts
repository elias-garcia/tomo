import assert from "node:assert/strict";
import { test } from "node:test";
import { groupSections } from "./entry-sections.ts";

const talks = {
  id: "talks",
  data: { title: "Talks", order: 2, entries: "date" },
} as const;
const studies = {
  id: "studies",
  data: { title: "Studies", order: 1, entries: "period" },
} as const;
const awards = {
  id: "awards",
  data: { title: "Awards", order: 3, entries: "date" },
} as const;

test("groupSections orders sections, sorts their entries and drops empty ones", () => {
  const grouped = groupSections(
    [talks, awards, studies],
    [
      {
        id: "talks/older",
        data: { title: "Older", date: "2023-01", cv: true },
      },
      {
        id: "talks/newer",
        data: { title: "Newer", date: "2024-05", cv: true },
      },
      {
        id: "studies/degree",
        data: { title: "Degree", start: "2012", end: "2016", cv: true },
      },
    ],
  );
  assert.deepEqual(
    grouped.map(({ title, entries }) => [
      title,
      entries.map(({ data }) => data.title),
    ]),
    [
      ["Studies", ["Degree"]],
      ["Talks", ["Newer", "Older"]],
    ],
  );
});

test("groupSections fails on an entry outside any section", () => {
  assert.throws(
    () =>
      groupSections(
        [talks],
        [
          {
            id: "prizes/one",
            filePath: "src/content/sections/prizes/one.mdx",
            data: { title: "One", date: "2024", cv: true },
          },
        ],
      ),
    /prizes\/one\.mdx has no section: add src\/content\/sections\/prizes\.yaml\./,
  );
});

test("groupSections fails on an entry with the wrong kind of date", () => {
  assert.throws(
    () =>
      groupSections(
        [talks],
        [
          {
            id: "talks/long",
            data: { title: "Long", start: "2020", end: "now", cv: true },
          },
        ],
      ),
    /has a period, but its section's entries have a date/,
  );
});

test("groupSections fails on an entry outside a section's folder", () => {
  for (const id of ["loose", "talks/2024/nested"]) {
    assert.throws(
      () =>
        groupSections(
          [talks],
          [{ id, data: { title: "Stray", date: "2024", cv: true } }],
        ),
      /is not in a section's folder/,
    );
  }
});
