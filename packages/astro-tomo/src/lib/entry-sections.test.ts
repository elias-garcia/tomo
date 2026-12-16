import assert from "node:assert/strict";
import { test } from "node:test";
import { groupSections } from "./entry-sections.ts";

const talks = {
  filePath: "src/content/sections/talks.yaml",
  data: { title: "Talks", order: 2, entries: "date" },
} as const;
const studies = {
  filePath: "src/content/sections/studies.yaml",
  data: { title: "Studies", order: 1, entries: "period" },
} as const;
const awards = {
  filePath: "src/content/sections/awards.yaml",
  data: { title: "Awards", order: 3, entries: "date" },
} as const;

test("groupSections orders sections, sorts their entries and drops empty ones", () => {
  const grouped = groupSections(
    [talks, awards, studies],
    [
      {
        id: "talks/older",
        filePath: "src/content/sections/talks/older.mdx",
        data: { title: "Older", date: "2023-01", cv: true },
      },
      {
        id: "talks/newer",
        filePath: "src/content/sections/talks/newer.mdx",
        data: { title: "Newer", date: "2024-05", cv: true },
      },
      {
        id: "studies/degree",
        filePath: "src/content/sections/studies/degree.mdx",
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
            filePath: "src/content/sections/talks/long.mdx",
            data: { title: "Long", start: "2020", end: "now", cv: true },
          },
        ],
      ),
    /has a period, but its section's entries have a date/,
  );
});

test("groupSections reads an entry's section from its file, not its id", () => {
  const grouped = groupSections(
    [talks],
    [
      {
        id: "talks",
        filePath: "src/content/sections/talks/index.mdx",
        data: { title: "Index", date: "2024", cv: true },
      },
    ],
  );
  assert.deepEqual(
    grouped.map(({ entries }) => entries.map(({ data }) => data.title)),
    [["Index"]],
  );
});

test("groupSections fails on an entry outside a section's folder", () => {
  for (const { id, filePath } of [
    { id: "loose", filePath: "src/content/sections/loose.mdx" },
    {
      id: "talks/2024/nested",
      filePath: "src/content/sections/talks/2024/nested.mdx",
    },
    { id: "talks/2024", filePath: "src/content/sections/talks/2024/index.mdx" },
  ]) {
    assert.throws(
      () =>
        groupSections(
          [talks],
          [{ id, filePath, data: { title: "Stray", date: "2024", cv: true } }],
        ),
      /is not in a section's folder/,
    );
  }
});

test("groupSections matches a folder to its section's file name, not its id", () => {
  const grouped = groupSections(
    [
      {
        filePath: "src/content/sections/Side Projects.yaml",
        data: { title: "Side projects", order: 1, entries: "date" },
      },
    ],
    [
      {
        id: "side-projects/one",
        filePath: "src/content/sections/Side Projects/one.mdx",
        data: { title: "One", date: "2024", cv: true },
      },
    ],
  );
  assert.deepEqual(
    grouped.map(({ title }) => title),
    ["Side projects"],
  );
});
