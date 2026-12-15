import {
  getCollection,
  getEntry,
  render,
  type CollectionEntry,
  type CollectionKey,
} from "astro:content";
import { z } from "astro/zod";
import type { entryFolders } from "./entries.ts";
import { compareText } from "./format.ts";
import { fill } from "./template.ts";

async function requireEntry<Collection extends CollectionKey>(
  collection: Collection,
  id: string,
) {
  const entry = await getEntry(collection, id);
  if (entry === undefined) {
    throw new Error(`The \`${collection}\` collection has no \`${id}\` entry.`);
  }
  return entry;
}

export async function getProfile() {
  const { data } = await requireEntry("profile", "profile");
  return data;
}

// The profile's email link: search's email action and security.txt's contact.
export function requireEmail(
  profile: CollectionEntry<"profile">["data"],
  purpose: string,
) {
  const email = profile.contact.find(({ href }) => href.startsWith("mailto:"));
  if (email === undefined) {
    throw new Error(`The profile has no \`mailto:\` contact for ${purpose}.`);
  }
  return email;
}

// Entries go newest first, by their date or the start of their range, then
// by title. Dates are "2024" or "2024-01", which sort by their characters,
// however the site's language collates text.
function compareDates(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function byDateThenTitle(
  a: { readonly date: string; readonly title: string },
  b: { readonly date: string; readonly title: string },
): number {
  return compareDates(b.date, a.date) || compareText(a.title, b.title);
}

function byStartThenTitle(
  a: { readonly start: string; readonly title: string },
  b: { readonly start: string; readonly title: string },
): number {
  return compareDates(b.start, a.start) || compareText(a.title, b.title);
}

export async function getWork() {
  const jobs = await getCollection("work");
  return jobs.sort((a, b) => byStartThenTitle(a.data, b.data));
}

export async function getProjects() {
  const projects = await getCollection("projects");
  return projects.sort((a, b) => byDateThenTitle(a.data, b.data));
}

export async function getTalks() {
  const talks = await getCollection("speaking");
  return talks.sort((a, b) => byDateThenTitle(a.data, b.data));
}

export async function getCourses() {
  const courses = await getCollection("teaching");
  return courses.sort((a, b) => byDateThenTitle(a.data, b.data));
}

export async function getEducation() {
  const degrees = await getCollection("education");
  return degrees.sort((a, b) => byStartThenTitle(a.data, b.data));
}

export async function withDescriptions<
  Entry extends CollectionEntry<(typeof entryFolders)[number]>,
>(entries: readonly Entry[]) {
  return Promise.all(
    entries.map(async (entry) => ({
      ...entry,
      Content: (await render(entry)).Content,
    })),
  );
}

const showsDrafts = import.meta.env.DEV;

function byNewest(
  a: CollectionEntry<"writing">,
  b: CollectionEntry<"writing">,
): number {
  return (
    b.data.date.valueOf() - a.data.date.valueOf() ||
    compareText(a.data.title, b.data.title)
  );
}

export async function getPosts() {
  const posts = await getCollection(
    "writing",
    ({ data }) => showsDrafts || !data.draft,
  );
  return posts.sort(byNewest);
}

export async function getPages() {
  const { data } = await requireEntry("pages", "pages");
  return data;
}

export async function getHomeCopy() {
  const { data } = await requireEntry("home", "home");
  return data;
}

export async function getLayoutCopy() {
  const { data } = await requireEntry("layout", "layout");
  return data;
}

export async function getNotFoundPage() {
  const { data } = await requireEntry("notFound", "not-found");
  return data;
}

export async function getPostCopy() {
  const { data } = await requireEntry("post", "post");
  return data;
}

export async function getSearchCopy() {
  const { data } = await requireEntry("search", "search");
  return data;
}

export async function getViewerCopy() {
  const { data } = await requireEntry("viewer", "viewer");
  return data;
}

export async function getWritingIndexCopy() {
  const { data } = await requireEntry("writingIndex", "writing-index");
  return data;
}

export async function getCvCopy() {
  const { data } = await requireEntry("cv", "cv");
  return data;
}

export async function getFeedTitle(): Promise<string> {
  const [profile, { writing }] = await Promise.all([getProfile(), getPages()]);
  return fill(writing.feedTitle, { name: profile.name, page: writing.title });
}

const readingTime = z.object({ minutesRead: z.number() });

// "4 min read".
export async function getReadingTime(
  post: CollectionEntry<"writing">,
): Promise<string> {
  const [{ remarkPluginFrontmatter }, copy] = await Promise.all([
    render(post),
    getPostCopy(),
  ]);
  const minutes = readingTime.parse(remarkPluginFrontmatter).minutesRead;
  return fill(copy.readingTime, { minutes: String(minutes) });
}

export type Topic = {
  readonly slug: string;
  readonly label: string;
  readonly count: number;
};

// Topics are not case sensitive; the label is the newest post's spelling.
// Keyed by slug, in label order.
export function getTopics(
  posts: readonly CollectionEntry<"writing">[],
): ReadonlyMap<string, Topic> {
  const topics = new Map<string, Topic>();
  for (const { data } of posts.toSorted(byNewest)) {
    const { slug, label } = data.topic;
    const existing = topics.get(slug);
    // Only case makes two topics one: "C" and "C#" would share an address.
    if (
      existing !== undefined &&
      existing.label.toLowerCase() !== label.toLowerCase()
    ) {
      throw new Error(
        `The topics "${existing.label}" and "${label}" would share one address (${slug}). Spell them the same, or make them differ in letters or digits.`,
      );
    }
    topics.set(slug, {
      slug,
      label: existing?.label ?? label,
      count: (existing?.count ?? 0) + 1,
    });
  }
  return new Map(
    [...topics].sort(([, a], [, b]) => compareText(a.label, b.label)),
  );
}

export function topicLabel(
  topics: ReadonlyMap<string, Topic>,
  topic: CollectionEntry<"writing">["data"]["topic"],
): string {
  return topics.get(topic.slug)?.label ?? topic.label;
}
