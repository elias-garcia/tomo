// Home's entries: Work's and Projects' in their own folders, and every other
// section's in a folder of the sections folder, beside the file that defines
// it.
export const entryFolders = ["work", "projects"] as const;
export const sectionsFolder = "sections";
// Where the sections and their entries are, from the site's root.
export const sectionsPath = `src/content/${sectionsFolder}`;
// Where a site's interface text is, from the site's root.
export const interfacePath = "src/content/interface";
