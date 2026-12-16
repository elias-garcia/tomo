// The address a page in the theme's src/pages/ has, as Astro routes a site's
// own: `writing/[slug].md.ts` is /writing/[slug].md, `index.astro` is /.
// Takes the file's path from that folder as its segments, so the platform's
// separator never reaches the pattern. A file that isn't a page has none.
export function pagePattern(segments: string[]): string | undefined {
  const path = segments.join("/");
  if (!/\.(astro|ts)$/.test(path)) {
    return undefined;
  }
  return `/${path.replace(/\.(astro|ts)$/, "").replace(/(^|\/)index$/, "")}`;
}
