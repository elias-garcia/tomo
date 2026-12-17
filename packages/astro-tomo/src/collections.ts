import { defineCollection, type SchemaContext } from "astro:content";
import { file, glob, type Loader } from "astro/loaders";
import { z } from "astro/zod";
import { existsSync } from "node:fs";
import {
  contentFolderPath,
  contentPath,
  entryFolders,
  sectionsFolder,
  type OptionalFolder,
} from "./lib/content-folders.ts";
import { interfaceText } from "./lib/interface-text.ts";
import { linkAddressSchema, shareDataSchema } from "./lib/link-preview.ts";
import { topicSlug } from "./lib/topics.ts";

// The loader's entries when its path, from the site's root, exists; none
// otherwise, without the warning Astro's loaders give for a missing path.
const ifPresent = (path: string, loader: Loader): Loader => ({
  name: loader.name,
  load: async (context) => {
    if (!existsSync(new URL(path, context.config.root))) {
      context.store.clear();
      return;
    }
    await loader.load(context);
  },
});

// A glob of an optional content folder.
const folderGlob = (folder: OptionalFolder, pattern: string) =>
  ifPresent(
    contentFolderPath(folder),
    glob({ pattern, base: `./${contentFolderPath(folder)}` }),
  );

const link = z.object({
  label: z.string(),
  href: z.url(),
});

const template = (...placeholders: readonly string[]) =>
  z.string().superRefine((text, context) => {
    for (const placeholder of placeholders) {
      if (!text.includes(placeholder)) {
        context.addIssue({
          code: "custom",
          message: `Missing the ${placeholder} placeholder.`,
        });
      }
    }
  });

const profile = defineCollection({
  loader: glob({ pattern: "profile.yaml", base: `./${contentPath}` }),
  schema: z.object({
    name: z.string(),
    role: z.string(),
    city: z.string(),
    // An ISO 3166 code ("PT"): the name comes from Intl. The footer clock says
    // the time "in {country}", where the timezone is.
    country: z.string().regex(/^[A-Z]{2}$/),
    timezone: z.string(),
    openToWork: z.boolean(),
    // Home's description: About is too long for search results and shares.
    description: z.string().min(1),
    about: z.array(z.string()),
    // On the CV only.
    skills: z
      .array(
        z
          .object({ label: z.string().min(1), text: z.string().min(1) })
          .strict(),
      )
      .default([]),
    contact: z.array(link.extend({ text: z.string() })),
  }),
});

// Home's entries. Their MDX bodies are checked by
// src/lib/mdast-entry-description.ts.

// "2024" or "2024-01". YAML reads a bare 2024 as a number, so it's read as
// text first.
const month = z.coerce
  .string()
  .regex(/^\d{4}(-(0[1-9]|1[0-2]))?$/, { error: "Use YYYY or YYYY-MM." });

// A page on this site ("/writing/…") or on another (https://…). Browsers
// read "//host" and "/\host" as another site that looks like this one's.
const entryLink = z.union([
  z.url({ protocol: /^https$/ }),
  z.string().regex(/^\/(?![/\\])/, { error: "Use /… or https://…." }),
]);

const shared = (image: SchemaContext["image"]) => ({
  title: z.string().min(1),
  // false: on the site only, left out of the CV PDF and /cv.md.
  cv: z.boolean().default(true),
  // The grey line: a job title, a venue, a course's provider, a school.
  subtitle: z.string().optional(),
  images: z
    .array(z.object({ src: image(), alt: z.string().min(1) }))
    .min(1)
    .max(3)
    .optional(),
  // Title, image and site come from the page, fetched by
  // the build (src/lib/link-previews-fetch.ts); set them only to replace the
  // page's own.
  attachment: z
    .object({
      href: linkAddressSchema,
      title: z.string().optional(),
      image: image().optional(),
      site: z.string().optional(),
    })
    .optional(),
});

// Checked last: Zod can't extend a schema once it has a refinement.
const imagesOrAttachment = (data: { images?: unknown; attachment?: unknown }) =>
  data.images === undefined || data.attachment === undefined;
const notBoth = {
  error: "An entry has images or an attachment, not both.",
  path: ["attachment"],
};

const range = { start: month, end: z.union([month, z.literal("now")]) };

const endsAfterStart = (data: { start: string; end: string }) =>
  data.end === "now" || data.end >= data.start;
const endBeforeStart = {
  error: "The end is before the start.",
  path: ["end"],
};

const section = <Schema extends z.ZodType>(
  folder: (typeof entryFolders)[number],
  schema: (context: SchemaContext) => Schema,
) =>
  defineCollection({
    loader: folderGlob(folder, "*.mdx"),
    schema,
  });

const dated = (image: SchemaContext["image"]) =>
  z
    .object({ date: month, link: entryLink.optional(), ...shared(image) })
    .strict()
    .refine(imagesOrAttachment, notBoth);

const period = (image: SchemaContext["image"]) =>
  z
    .object({ ...range, link: entryLink.optional(), ...shared(image) })
    .strict()
    .refine(imagesOrAttachment, notBoth)
    .refine(endsAfterStart, endBeforeStart);

// A job's head opens it, so it has no link.
const work = section("work", ({ image }) =>
  z
    .object({ ...range, place: z.string().min(1), ...shared(image) })
    .strict()
    .refine(imagesOrAttachment, notBoth)
    .refine(endsAfterStart, endBeforeStart),
);

const projects = section("projects", ({ image }) => dated(image));

// The sections after Writing, which the site defines: each one is a YAML
// file, and its entries are in the folder of the same name beside it.
const sections = defineCollection({
  loader: folderGlob(sectionsFolder, "*.yaml"),
  schema: z
    .object({
      title: z.string().min(1),
      // Sections go in this order after Writing, lowest first.
      order: z.number(),
      // What each entry has: one date, or a start and an end.
      entries: z.enum(["date", "period"]),
    })
    .strict(),
});

// Each entry's folder and shape are checked against its section by
// src/lib/entry-sections.ts, since a schema can't read another collection.
const sectionEntries = defineCollection({
  loader: folderGlob(sectionsFolder, "**/*.mdx"),
  schema: ({ image }) => z.union([dated(image), period(image)]),
});

// Keyed by address. Written by the build (src/lib/link-previews-fetch.ts),
// never by hand.
const linkPreviewsPath = "src/assets/link-previews/previews.json";
// A site that has never had a link card has no saved previews.
const linkPreviews = defineCollection({
  loader: {
    ...ifPresent(linkPreviewsPath, file(linkPreviewsPath)),
    // Astro labels the loader's messages with its name.
    name: "link-previews",
  },
  // The saved image path, resolved as an image of the build.
  schema: ({ image }) => shareDataSchema.extend({ image: image().optional() }),
});

const cvFormat = z.object({
  label: z.string(),
  keywords: z.array(z.string()).default([]),
  description: z.string(),
});

const cv = defineCollection({
  loader: interfaceText("cv"),
  schema: z.object({
    title: template("{name}"),
    file: template("{name}"),
    skills: z.string(),
    formats: z.object({ pdf: cvFormat, markdown: cvFormat }),
  }),
});

const writing = defineCollection({
  // Flat: a post's file name is its address.
  loader: folderGlob("writing", "*.mdx"),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    topic: z
      .string()
      .refine((label) => topicSlug(label) !== "", {
        error: "A topic needs at least one letter or digit.",
      })
      .transform((label) => ({ label, slug: topicSlug(label) })),
    draft: z.boolean().default(false),
  }),
});

const pages = defineCollection({
  loader: interfaceText("pages"),
  schema: z.object({
    home: z.object({ title: z.string(), description: z.string() }),
    writing: z.object({
      title: z.string(),
      intro: z.string(),
      description: z.string(),
      feedTitle: template("{name}", "{page}"),
    }),
    writingTopic: z.object({
      title: template("{topic}", "{page}"),
      description: template("{topic}", "{name}"),
    }),
  }),
});

const notFound = defineCollection({
  loader: interfaceText("not-found"),
  schema: z.object({
    label: z.string(),
    title: z.string(),
    intro: z.string(),
    introWithAddress: template("{address}"),
    suggestionsTitle: z.string(),
    report: template("{link}"),
    reportLink: z.string(),
    reportSubject: template("{address}"),
    reportSubjectPlain: z.string(),
    reportBody: template("{url}", "{referrer}"),
  }),
});

const post = defineCollection({
  loader: interfaceText("post"),
  schema: z.object({
    readingTime: template("{minutes}"),
    copyPage: z.string(),
    copyPageName: z.string(),
    copyCode: z.string(),
    codeName: template("{language}"),
    plainCodeName: z.string(),
    copyCodeName: template("{language}"),
    copied: z.string(),
    copyFailed: z.string(),
    topicName: template("{topic}"),
    more: z.string(),
    previous: z.string(),
    next: z.string(),
    footnotes: z.string(),
    footnoteName: template("{number}"),
    footnoteBack: template("{number}"),
    sectionLink: z.string(),
    tableName: z.string(),
    callout: z.string(),
    replay: z.string(),
  }),
});

const counts = z.object({
  one: template("{count}"),
  other: template("{count}"),
});

const layout = defineCollection({
  loader: interfaceText("layout"),
  schema: z.object({
    pageTitle: template("{page}", "{name}"),
    shareAlt: template("{name}", "{role}"),
    postShareAlt: template("{title}", "{description}"),
    skip: z.string(),
    navName: z.string(),
    homeName: template("{name}"),
    newTab: z.string(),
    clock: template("{time}", "{country}"),
    sameTime: z.string(),
    ahead: template("{amount}"),
    behind: template("{amount}"),
    credit: template("{name}", "{year}"),
    hints: z.object({
      escape: z.string(),
      move: z.string(),
      close: z.string(),
    }),
  }),
});

const home = defineCollection({
  loader: interfaceText("home"),
  schema: z.object({
    role: template("{role}", "{city}", "{country}"),
    about: z.string(),
    work: z.string(),
    projects: z.string(),
    contact: z.string(),
    downloadCv: z.string(),
    openToWork: z.string(),
    allPosts: z.string(),
    present: z.string(),
  }),
});

const writingIndex = defineCollection({
  loader: interfaceText("writing-index"),
  schema: z.object({
    subscribe: z.string(),
    filterName: z.string(),
    all: z.string(),
  }),
});

const viewer = defineCollection({
  loader: interfaceText("viewer"),
  schema: z.object({
    close: z.string(),
    previous: z.string(),
    next: z.string(),
    open: template("{index}", "{count}", "{title}"),
    openOne: template("{title}"),
    label: template("{index}", "{count}", "{title}"),
    labelOne: template("{title}"),
    position: template("{index}", "{count}"),
  }),
});

const search = defineCollection({
  loader: interfaceText("search"),
  schema: z.object({
    button: z.string(),
    shortcut: z.string(),
    shortcutOther: z.string(),
    dialog: z.string(),
    input: z.object({
      label: z.string(),
      labelWithoutPosts: z.string(),
    }),
    clear: z.string(),
    clearName: z.string(),
    close: z.string(),
    results: z.string(),
    goTo: z.string(),
    actions: z.string(),
    email: z.string(),
    cv: z.object({
      placeholder: z.string(),
      noMatch: template("{query}"),
      back: z.string(),
    }),
    rss: z.object({ title: z.string(), line: z.string() }),
    noResults: z.object({
      title: template("{query}"),
      titleWithoutPosts: template("{query}"),
      hint: z.string(),
      hintWithoutPosts: z.string(),
    }),
    topics: z.string(),
    suggest: z.string(),
    suggestion: z.object({
      title: template("{query}"),
      line: z.string(),
      subject: template("{query}"),
    }),
    hints: z.object({ open: z.string(), back: z.string() }),
    resultCount: counts,
    postCount: counts,
  }),
});

export const collections = {
  profile,
  cv,
  pages,
  notFound,
  layout,
  home,
  writingIndex,
  search,
  viewer,
  post,
  work,
  projects,
  sections,
  sectionEntries,
  linkPreviews,
  writing,
};
