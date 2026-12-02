import { getPages, getPosts } from "./content.ts";
import type { Section } from "./navigation.ts";
import { routes } from "./routes.ts";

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
