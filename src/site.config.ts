// Options about the site itself, not facts about the author (those are the
// profile, in src/content/site.yaml). DESIGN.md §8, Site settings.
export const site = {
  // The search dialog, its header button and ⌘K / Ctrl+K. Off, the whole
  // feature is left out of the build.
  search: true,
} satisfies { search: boolean };
