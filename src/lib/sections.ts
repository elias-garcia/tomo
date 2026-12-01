import { getPage, getPosts } from "./content.ts";
import type { Section } from "./navigation.ts";
import { routes } from "./routes.ts";

// Writing exists only with a published post: drafts don't count. Without
// one, its pages and every link to it are left out (DESIGN.md §8).
export const hasWriting = (await getPosts()).length > 0;

// The site's sections, in navigation order.
export async function getSections(): Promise<readonly Section[]> {
  const [home, writing] = await Promise.all([
    getPage("home"),
    getPage("writing"),
  ]);
  return [
    { label: home.title, href: routes.home, intro: home.intro },
    ...(hasWriting
      ? [{ label: writing.title, href: routes.writing, intro: writing.intro }]
      : []),
  ];
}
