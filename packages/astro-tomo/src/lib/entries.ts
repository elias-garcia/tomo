import type { CollectionEntry } from "astro:content";
import { compareCodeUnits } from "./code-units.ts";
import type { entryFolders } from "./content-folders.ts";
import { compareText } from "./format.ts";

type Dated = CollectionEntry<
  (typeof entryFolders)[number] | "sectionEntries"
>["data"];

const startOf = (data: Dated) => ("date" in data ? data.date : data.start);

// Entries go newest first, by their date or the start of their range, then
// by title.
export function byNewestThenTitle(a: Dated, b: Dated): number {
  return (
    compareCodeUnits(startOf(b), startOf(a)) || compareText(a.title, b.title)
  );
}
