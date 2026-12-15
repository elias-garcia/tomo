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
      { id: "talks/older", data: { title: "Older", date: "2023-01" } },
      { id: "talks/newer", data: { title: "Newer", date: "2024-05" } },
      { id: "studies/degree", data: { title: "Degree", start: "2012" } },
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
            data: { title: "One", date: "2024" },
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
        [{ id: "talks/long", data: { title: "Long", start: "2020" } }],
      ),
    /has a period, but its section's entries have a date/,
  );
});
