import type { AstroIntegrationLogger } from "astro";
import { z } from "astro/zod";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { parse } from "yaml";
import { compareCodeUnits } from "./code-units.ts";
import {
  contentPath,
  entryFolders,
  sectionsFolder,
} from "./content-folders.ts";
import {
  imageType,
  linkAddressSchema,
  readShareData,
  shareDataSchema,
  type ShareData,
} from "./link-preview.ts";
import { domain } from "./domain.ts";

// Fetches what each link attachment's page says about itself when shared
// into the site's src/assets/link-previews/: previews.json, beside the
// images it points to. Runs before every build, ahead of the content it
// feeds, and fetches every address each time. An address that can't be
// fetched keeps what was saved for it and prints a warning: link previews
// never fail the build.
const outputName = "previews.json";
// Where the saved data points to an image, relative to the JSON file.
const imagePath = "./";

const timeout = 5000;
const maximumRedirects = 3;
const maximumPageBytes = 2_000_000;
const maximumImageBytes = 10_000_000;
// Some sites (YouTube) send a page without its share data now and then: it's
// asked for again, up to this many times in all.
const attempts = 3;

const entrySchema = z.object({
  attachment: z.object({ href: linkAddressSchema }).optional(),
});
const savedSchema = z.record(z.string(), shareDataSchema);
type Saved = z.infer<typeof savedSchema>;

// Follows redirects by hand, so every step is checked to be https.
async function request(address: string, signal: AbortSignal) {
  let url = new URL(address);
  for (let redirects = 0; ; redirects += 1) {
    if (url.protocol !== "https:") {
      throw new Error(`${url.href} isn't https`);
    }
    const response = await fetch(url, {
      redirect: "manual",
      signal,
    });
    const location = response.headers.get("location");
    if (response.ok) {
      return { response, url };
    }
    // A body that won't be read is let go, so its connection closes.
    await response.body?.cancel();
    if (response.status < 300 || response.status >= 400 || location === null) {
      throw new Error(`${url.href} answered ${String(response.status)}`);
    }
    if (redirects === maximumRedirects) {
      throw new Error(`more than ${String(maximumRedirects)} redirects`);
    }
    url = new URL(location, url);
  }
}

// `stop` is matched on the bytes as Latin-1, where ASCII tags read the same
// in any encoding, with the end of the previous chunk kept, so a tag split
// between two chunks is still found.
async function readBody(response: Response, limit: number, stop?: RegExp) {
  if (response.body === null) {
    throw new Error("an empty response");
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  let tail = "";
  for await (const chunk of response.body) {
    chunks.push(chunk);
    size += chunk.byteLength;
    if (size > limit) {
      throw new Error(`more than ${String(limit)} bytes`);
    }
    const text = tail + Buffer.from(chunk).toString("latin1");
    if (stop?.test(text) === true) {
      break;
    }
    tail = text.slice(-16);
  }
  return Buffer.concat(chunks);
}

async function fetchPage(address: string) {
  const signal = AbortSignal.timeout(timeout);
  const { response, url } = await request(address, signal);
  // A page that sends us to another site (a consent or sign-in page) isn't
  // the page linked: its title would replace the card's.
  if (domain(url.href) !== domain(address)) {
    await response.body?.cancel();
    throw new Error(`it sent us to ${url.host}`);
  }
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.startsWith("text/html")) {
    await response.body?.cancel();
    throw new Error(`not an HTML page (${contentType})`);
  }
  const charset =
    /charset="?([^";]+)/i.exec(contentType)?.[1]?.trim() ?? "utf-8";
  const decoder = new TextDecoder(charset);
  // The share data is in the <head>: the rest of the page isn't read.
  const bytes = await readBody(response, maximumPageBytes, /<\/head>|<body/i);
  return readShareData(decoder.decode(bytes), address);
}

// A page without Open Graph tags, after every attempt, only stands in for
// one never saved: its <title> alone is worse than what was.
async function fetchShareData(
  address: string,
  saved: boolean,
): Promise<ShareData> {
  for (let attempt = 1; ; attempt += 1) {
    const { data, openGraph } = await fetchPage(address);
    if (openGraph) {
      return data;
    }
    if (attempt === attempts) {
      if (saved) {
        throw new Error("the page came without its share data");
      }
      return data;
    }
  }
}

// Named after the page's address, so each page keeps one image.
async function saveImage(images: URL, address: string, image: string) {
  const { response } = await request(image, AbortSignal.timeout(timeout));
  const bytes = await readBody(response, maximumImageBytes);
  const extension = imageType(bytes);
  if (extension === undefined) {
    throw new Error(`${image} isn't a JPEG, PNG, WebP, AVIF or GIF image`);
  }
  const name = `${createHash("sha256").update(address).digest("hex").slice(0, 16)}.${extension}`;
  await writeFile(new URL(name, images), bytes);
  return `${imagePath}${name}`;
}

// An entry's attachment address, read from its file's frontmatter.
export function attachmentAddress(
  text: string,
  path: string,
): string | undefined {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (frontmatter === undefined) {
    throw new Error(`${path} has no frontmatter.`);
  }
  return entrySchema.parse(parse(frontmatter)).attachment?.href;
}

// Sorted: the folders list their files in a different order on each system,
// and the saved file keeps this order.
export function previewAddresses(addresses: string[]): string[] {
  return [...new Set(addresses)].sort(compareCodeUnits);
}

// Images of addresses no longer linked, or saved under another format; the
// saved data shares their folder.
export function unusedImages(fileNames: string[], previews: Saved): string[] {
  const used = new Set(
    Object.values(previews).flatMap(({ image }) =>
      image === undefined ? [] : image.slice(imagePath.length),
    ),
  );
  return fileNames.filter((name) => name !== outputName && !used.has(name));
}

function reason(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

export async function fetchLinkPreviews(
  root: URL,
  logger: AstroIntegrationLogger,
): Promise<void> {
  const content = new URL(`${contentPath}/`, root);
  const images = new URL("src/assets/link-previews/", root);
  const output = new URL(outputName, images);

  // Read from the files: this runs before Astro loads the content.
  const sections = new URL(`${sectionsFolder}/`, content);
  const sectionFolders = existsSync(sections)
    ? (await readdir(sections, { withFileTypes: true }))
        .filter((file) => file.isDirectory())
        .map(({ name }) => `${sectionsFolder}/${name}`)
    : [];
  const attachmentAddresses: string[] = [];
  for (const section of [...entryFolders, ...sectionFolders]) {
    const folder = new URL(`${section}/`, content);
    // A section with no entries yet has no folder: git keeps no empty ones.
    if (!existsSync(folder)) {
      continue;
    }
    for (const name of (await readdir(folder)).filter((file) =>
      file.endsWith(".mdx"),
    )) {
      const address = attachmentAddress(
        await readFile(new URL(name, folder), "utf8"),
        `${contentPath}/${section}/${name}`,
      );
      if (address !== undefined) {
        attachmentAddresses.push(address);
      }
    }
  }
  // A site that has never had a link card has no saved previews.
  const savedText = existsSync(output)
    ? await readFile(output, "utf8")
    : undefined;
  const saved =
    savedText === undefined ? {} : savedSchema.parse(JSON.parse(savedText));

  const addresses = previewAddresses(attachmentAddresses);
  if (addresses.length === 0 && savedText === undefined) {
    return;
  }
  await mkdir(images, { recursive: true });

  const previews: Saved = {};
  for (const address of addresses) {
    const before = saved[address];
    try {
      const { image, ...page } = await fetchShareData(
        address,
        before !== undefined,
      );
      // A page that shows no image for now keeps the saved one.
      let savedImage = before?.image;
      if (image === undefined && savedImage !== undefined) {
        logger.warn(
          `kept the saved image for ${address}: the page has none now.`,
        );
      }
      if (image !== undefined) {
        try {
          savedImage = await saveImage(images, address, image);
        } catch (error) {
          logger.warn(`kept the saved image for ${address}: ${reason(error)}.`);
        }
      }
      previews[address] = {
        ...page,
        ...(savedImage !== undefined && { image: savedImage }),
      };
    } catch (error) {
      if (before !== undefined) {
        previews[address] = before;
      }
      logger.warn(
        `${before === undefined ? "no card data" : "kept the saved card"} for ${address}: ${reason(error)}.`,
      );
    }
  }

  for (const name of unusedImages(await readdir(images), previews)) {
    await rm(new URL(name, images));
  }

  const json = `${JSON.stringify(previews, null, 2)}\n`;
  if (json !== savedText) {
    await writeFile(output, json);
  }
  logger.info(
    `${String(Object.keys(previews).length)} of ${String(addresses.length)} saved.`,
  );
}
