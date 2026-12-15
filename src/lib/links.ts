import { routes } from "./routes.ts";
import { siteLocale } from "./site-locale.ts";

export function leavesSite(href: string | undefined): href is string {
  return href !== undefined && !href.startsWith("/");
}

// Links to other websites open in a new tab, and so does the RSS feed, so
// its raw XML doesn't replace the page. Pages on this site, downloads and
// `mailto:` links (which open the mail app, not a page) do not.
export function opensNewTab(href: string | undefined): boolean {
  return (
    href !== undefined && (/^https?:\/\//.test(href) || href === routes.feed)
  );
}

// A link that opens in a new tab isn't loaded ahead of the click either:
// Astro's prefetch skips other sites by itself, but not this site's feed.
export function linkTarget(href: string | undefined) {
  return opensNewTab(href)
    ? {
        target: "_blank",
        rel: "noopener noreferrer",
        "data-astro-prefetch": "false",
      }
    : {};
}

// An address's site, without "www." ("youtube.com").
export function domain(href: string): string {
  return new URL(href).hostname.replace(/^www\./, "");
}

// An address as a CV writes it out, for reading on paper:
// "github.com/someone" for https://www.github.com/someone/, and the
// address alone for an email.
export function writtenAddress(href: string): string {
  const url = new URL(href);
  if (url.protocol === "mailto:") {
    return url.pathname;
  }
  const path = url.pathname.replace(/\/$/, "");
  return `${domain(href)}${path}${url.search}${url.hash}`;
}

const graphemes = new Intl.Segmenter(siteLocale, { granularity: "grapheme" });

// Keeps the external arrow off the start of a line. Split by grapheme, so an
// emoji made of several code points is never cut.
export function arrowTail(label: string): { start: string; end: string } {
  const characters = Array.from(
    graphemes.segment(label),
    ({ segment }) => segment,
  );
  const lastBreak = characters.findLastIndex((character) =>
    /[\s./@-]/.test(character),
  );
  const after = characters.slice(lastBreak + 1);
  const end =
    after.length === 0 || after.length > 12 ? characters.slice(-3) : after;
  return {
    start: characters.slice(0, characters.length - end.length).join(""),
    end: end.join(""),
  };
}
