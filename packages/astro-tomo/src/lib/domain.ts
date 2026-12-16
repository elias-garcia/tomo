// An address's site, without "www." ("youtube.com").
export function domain(href: string): string {
  return new URL(href).hostname.replace(/^www\./, "");
}
