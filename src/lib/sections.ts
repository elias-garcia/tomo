import { getPages, getPosts } from "./content.ts";
import type { Section } from "./navigation.ts";
import { routes } from "./routes.ts";

// Writing exists only with a published post: drafts don't count. Without
// one, its pages and every link to it are left out (DESIGN.md §8).
export const hasWriting = (await getPosts()).length > 0;

// The site's sections, in navigation order.
export async function getSections(): Promise<readonly Section[]> {
  const { home, writing } = await getPages();
  return [
    { label: home.title, href: routes.home, description: home.description },
    ...(hasWriting
      ? [
          {
            label: writing.title,
            href: routes.writing,
            description: writing.description,
          },
        ]
      : []),
  ];
}
