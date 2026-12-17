import { relative } from "node:path";
import { fileURLToPath } from "node:url";
import { defineMdastPlugin, type PluginFactoryContext } from "satteri";
import {
  contentPath,
  entryFolders,
  sectionsFolder,
} from "./content-folders.ts";
import { describeDisallowed, disallowedNodes } from "./entry-description.ts";

const folders = [...entryFolders, `${sectionsFolder}/[^/]+`].join("|");
const entryFile = new RegExp(`/${contentPath}/(${folders})/[^/]+\\.mdx$`);

// Fails the build when an entry's description holds more than it may
// (src/lib/entry-description.ts). Posts aren't checked.
export function mdastEntryDescriptionPlugin({ fileURL }: PluginFactoryContext) {
  if (fileURL === undefined || !entryFile.test(fileURL.pathname)) {
    return null;
  }
  const file = relative(process.cwd(), fileURLToPath(fileURL));
  return defineMdastPlugin({
    name: "entry-description",
    before(root) {
      const found = disallowedNodes(root);
      if (found.length > 0) {
        throw new Error(describeDisallowed(found, file));
      }
    },
  });
}
