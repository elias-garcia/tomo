import { routes } from "./routes.ts";

export type Section = {
  readonly label: string;
  readonly href: string;
  readonly description: string;
};

// The deployed site's URL (`site` in astro.config.ts), which absolute links
// need. `use` says what needed it, in the error.
export function requireSite(site: URL | undefined, use: string): URL {
  if (site === undefined) {
    throw new Error(`Set \`site\` in astro.config.ts for ${use}.`);
  }
  return site;
}

export function toPath(pathname: string): string {
  const path = pathname
    .replace(/\.html$/, "")
    .replace(/\/index$/, "")
    .replace(/\/$/, "");
  return path === "" ? "/" : path;
}

export function currentState(
  href: string,
  pathname: string,
): "page" | "true" | undefined {
  const path = toPath(pathname);
  if (path === href) {
    return "page";
  }
  if (href !== routes.home && path.startsWith(`${href}/`)) {
    return "true";
  }
  return undefined;
}
