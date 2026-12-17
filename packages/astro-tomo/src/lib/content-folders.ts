// Home's entries: Work's and Projects' in their own folders, and every other
// section's in a folder of the sections folder, beside the file that defines
// it.
export const entryFolders = ["work", "projects"] as const;
export const sectionsFolder = "sections";
// Where a site's content is, from the site's root.
export const contentPath = "src/content";
// Where a site's interface text is, from the site's root.
export const interfacePath = `${contentPath}/interface`;

// The content folders a site may leave out: one it doesn't have has no
// entries.
export const optionalFolders = [
  ...entryFolders,
  sectionsFolder,
  "writing",
] as const;
export type OptionalFolder = (typeof optionalFolders)[number];

// A folder's path from the site's root.
export const contentFolderPath = (folder: OptionalFolder) =>
  `${contentPath}/${folder}`;

// Where the sections and their entries are, from the site's root.
export const sectionsPath = contentFolderPath(sectionsFolder);
