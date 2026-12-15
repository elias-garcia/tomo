import { compareCodeUnits, compareText } from "./format.ts";

// Home's entries: Work's and Projects' in their own folders, and every other
// section's in a folder of the sections folder, beside the file that defines
// it.
export const entryFolders = ["work", "projects"] as const;
export const sectionsFolder = "sections";
// Where the sections and their entries are, from the project's root.
export const sectionsPath = `src/content/${sectionsFolder}`;

type Dated = { readonly title: string } & (
  { readonly date: string } | { readonly start: string }
);

const startOf = (data: Dated) => ("date" in data ? data.date : data.start);

// Entries go newest first, by their date or the start of their range, then
// by title.
export function byNewestThenTitle(a: Dated, b: Dated): number {
  return (
    compareCodeUnits(startOf(b), startOf(a)) || compareText(a.title, b.title)
  );
}
