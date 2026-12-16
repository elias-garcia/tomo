import type { CollectionEntry } from "astro:content";
import { dirname } from "node:path";
import { sectionsPath } from "./content-folders.ts";
import { byNewestThenTitle } from "./entries.ts";
import { compareText } from "./format.ts";

type Section = Pick<CollectionEntry<"sections">, "filePath" | "data">;

type SectionEntry = Pick<
  CollectionEntry<"sectionEntries">,
  "id" | "filePath" | "data"
>;

// A path in the sections folder, split into its parts: "speaking/my-talk.mdx"
// is ["speaking", "my-talk.mdx"]. Read from files' paths, not ids: the glob
// loader slugs ids and drops a trailing "/index" from them.
const partsOf = (filePath: string | undefined) =>
  filePath?.startsWith(`${sectionsPath}/`)
    ? filePath.slice(sectionsPath.length + 1).split("/")
    : [];

// A section's name is its file's: "speaking.yaml" is "speaking".
const nameOf = ({ filePath }: Section) => {
  const parts = partsOf(filePath);
  return parts.length === 1 ? parts[0]?.replace(/\.yaml$/, "") : undefined;
};

// An entry's file is in its section's folder: "speaking/my-talk.mdx".
// Anything else is not in a section's folder.
const sectionOf = ({ filePath }: SectionEntry) => {
  const parts = partsOf(filePath);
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
        `${file} is not in a section's folder: move it to ${sectionsPath}/<section>/.`,
      );
    }
    const section = sections.find((section) => nameOf(section) === folder);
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
        .filter((entry) => sectionOf(entry) === nameOf(section))
        .toSorted((a, b) => byNewestThenTitle(a.data, b.data)),
    }))
    .filter(({ entries }) => entries.length > 0);
}
