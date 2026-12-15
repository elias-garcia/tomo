// The site's address, checked once for the whole build. Routes are
// root-relative, so a path would be dropped from every absolute address, and
// the link check reads the domain as an https:// origin.
export function siteAddress(url: string): string {
  const address = URL.parse(url);
  if (
    address === null ||
    address.protocol !== "https:" ||
    address.href !== `${address.origin}/`
  ) {
    throw new Error(
      `Set \`url\` in src/site.config.ts to an https:// address with no path, like "https://example.com", not "${url}".`,
    );
  }
  return address.origin;
}
