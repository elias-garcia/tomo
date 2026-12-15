import { dirname } from "node:path";
import { compareCodeUnits, compareText } from "./format.ts";

// Entries go newest first, by their date or the start of their range, then
// by title.
type Dated = { readonly title: string } & (
  { readonly date: string } | { readonly start: string }
);

const startOf = (data: Dated) => ("date" in data ? data.date : data.start);

export function byStartThenTitle(a: Dated, b: Dated): number {
  return (
    compareCodeUnits(startOf(b), startOf(a)) || compareText(a.title, b.title)
  );
}

type Section = {
  readonly id: string;
  readonly data: {
    readonly title: string;
    readonly order: number;
    readonly entries: "date" | "period";
  };
};

type SectionEntry = {
  readonly id: string;
  readonly filePath?: string | undefined;
  readonly data: Dated;
};

// An entry's id starts with its section's folder: "speaking/my-talk".
const sectionOf = ({ id }: SectionEntry) => id.slice(0, id.indexOf("/"));

// The sections after Writing that have entries, in their order, each with
// its entries. An entry outside any section, or with the wrong kind of
// date for its section, fails the build.
export function groupSections<Entry extends SectionEntry>(
  sections: readonly Section[],
  entries: readonly Entry[],
) {
  for (const entry of entries) {
    const section = sections.find(({ id }) => id === sectionOf(entry));
    const file = entry.filePath ?? entry.id;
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
        .toSorted((a, b) => byStartThenTitle(a.data, b.data)),
    }))
    .filter(({ entries }) => entries.length > 0);
}
