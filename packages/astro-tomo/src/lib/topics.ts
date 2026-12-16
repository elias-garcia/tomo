import { hyphenated } from "./format.ts";

// A topic's address: lower case, so topics aren't case sensitive ("AI" and
// "ai" are one), and safe in a URL ("UI/UX" → "ui-ux", "C#" → "c").
export function topicSlug(topic: string): string {
  return hyphenated(topic).toLowerCase();
}
