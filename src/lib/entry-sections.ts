import type { CollectionEntry } from "astro:content";
import { dirname } from "node:path";
import { byNewestThenTitle, sectionsFolder } from "./entries.ts";
import { compareText } from "./format.ts";

type Section = Pick<CollectionEntry<"sections">, "id" | "data">;

type SectionEntry = Pick<
  CollectionEntry<"sectionEntries">,
  "id" | "filePath" | "data"
>;

// An entry's id is its section's folder and its name: "speaking/my-talk".
// Anything else is not in a section's folder.
const sectionOf = ({ id }: SectionEntry) => {
  const parts = id.split("/");
  return parts.length === 2 ? parts[0] : undefined;
};

// The sections after Writing that have entries, in their order, each with
// its entries. An entry outside any section, or with the wrong kind of
// date for its section, fails the build.
export function groupSections<Entry extends SectionEntry>(
  sections: readonly Section[],
  entries: readonly Entry[],
) {
  for (const entry of entries) {
    const file = entry.filePath ?? entry.id;
    const folder = sectionOf(entry);
    if (folder === undefined) {
      throw new Error(
        `${file} is not in a section's folder: move it to src/content/${sectionsFolder}/<section>/.`,
      );
    }
    const section = sections.find(({ id }) => id === folder);
    if (section === undefined) {
      throw new Error(`${file} has no section: add ${dirname(file)}.yaml.`);
    }
    const shape = "date" in entry.data ? "date" : "period";
    if (shape !== section.data.entries) {
      throw new Error(
        `${file} has a ${shape}, but its section's entries have a ${section.data.entries}.`,
      );
    }
  }
  return sections
    .toSorted(
      (a, b) =>
        a.data.order - b.data.order || compareText(a.data.title, b.data.title),
    )
    .map((section) => ({
      title: section.data.title,
      entries: entries
        .filter((entry) => sectionOf(entry) === section.id)
        .toSorted((a, b) => byNewestThenTitle(a.data, b.data)),
    }))
    .filter(({ entries }) => entries.length > 0);
}
