import type { CollectionEntry } from "astro:content";
import type { BlogPosting, Person, WebSite, WithContext } from "schema-dts";
import { isoDate } from "./format.ts";

type Profile = CollectionEntry<"profile">["data"];

// Schema.org data for search engines and agents, typed with schema-dts so a
// misspelt property or a wrong value fails the build.

// The two blocks name each other by these, so they read as one graph.
const personId = (site: URL) => new URL("#person", site).href;
const websiteId = (site: URL) => new URL("#website", site).href;

// The site itself, so search results can name it.
export function website(profile: Profile, site: URL): WithContext<WebSite> {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": websiteId(site),
    name: profile.name,
    url: site.href,
    author: { "@id": personId(site) },
  };
}

export function person(
  profile: Profile,
  site: URL,
  image: URL,
): WithContext<Person> {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    "@id": personId(site),
    name: profile.name,
    jobTitle: profile.role,
    url: site.href,
    image: image.href,
    // Profiles elsewhere: every contact link but email.
    sameAs: profile.contact
      .map(({ href }) => href)
      .filter((href) => href.startsWith("https://")),
    address: {
      "@type": "PostalAddress",
      addressLocality: profile.city,
      addressCountry: profile.country,
    },
  };
}

export function blogPosting(
  post: CollectionEntry<"writing">,
  topic: string,
  author: Profile,
  site: URL,
  url: URL,
  image: URL,
): WithContext<BlogPosting> {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.data.title,
    description: post.data.description,
    datePublished: isoDate(post.data.date),
    url: url.href,
    mainEntityOfPage: url.href,
    image: image.href,
    about: { "@type": "Thing", name: topic },
    author: { "@type": "Person", name: author.name, url: site.href },
  };
}
