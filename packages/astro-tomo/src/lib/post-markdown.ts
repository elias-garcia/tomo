import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import type { CollectionEntry } from "astro:content";
import { posix } from "node:path";
import { formatLongDate } from "./format.ts";
import { readerParts } from "./reader-markdown.ts";

// ![alt](path)
const imagePath = /(?<=!\[[^\]]*\]\()[^)\s]+/g;

const assets = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/**/*.{avif,gif,jpeg,jpg,png,webp}",
  { eager: true },
);

// Images point to their built file, as a full URL: the Markdown is read
// away from the site.
async function resolveImages(
  markdown: string,
  filePath: string,
  site: URL,
): Promise<string> {
  const urls = new Map<string, string>();
  for (const [path] of markdown.matchAll(imagePath)) {
    if (URL.canParse(path) || urls.has(path)) {
      continue;
    }
    const asset = assets[posix.join("/", posix.dirname(filePath), path)];
    if (asset === undefined) {
      throw new Error(`${filePath}: image "${path}" is not in src/assets.`);
    }
    const { src } = await getImage({ src: asset.default });
    urls.set(path, new URL(src, site).href);
  }
  return markdown.replace(imagePath, (path) => urls.get(path) ?? path);
}

export async function renderPostMarkdown(
  post: CollectionEntry<"writing">,
  site: URL,
): Promise<string> {
  const { title, date } = post.data;
  const parts = await Promise.all(
    readerParts(post.body ?? "").map(({ code, text }) =>
      code ? text : resolveImages(text, post.filePath ?? "", site),
    ),
  );
  return `# ${title}\n\n${formatLongDate(date)}\n\n${parts.join("").trim()}\n`;
}
