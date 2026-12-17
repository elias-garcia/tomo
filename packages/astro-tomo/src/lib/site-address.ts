// The site's address, checked once for the whole build. Routes are
// root-relative, so a path would be dropped from every absolute address.
export function siteAddress(url: string | undefined): string {
  const address = url === undefined ? null : URL.parse(url);
  if (
    address === null ||
    address.protocol !== "https:" ||
    address.href !== `${address.origin}/`
  ) {
    throw new Error(
      `Set \`site\` in astro.config.ts to an https:// address with no path, like "https://example.com", not "${String(url)}".`,
    );
  }
  return address.origin;
}
