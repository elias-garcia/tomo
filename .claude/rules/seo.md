---
paths:
  - "packages/astro-tomo/src/layouts/**"
  - "packages/astro-tomo/src/pages/**"
  - "packages/astro-tomo/src/lib/share-image.ts"
  - "packages/astro-tomo/src/lib/structured-data.ts"
  - "starter/vercel.json"
---

# Page metadata and sharing

- **The page's own words lead the title, then the site** ("{page} · {name}"): people scan the start of a title and tabs cut the end. Home is the name alone; a topic page is "{topic} · Writing · {name}". The template is `pageTitle` in the content.
- **The share title (`og:title`) is the page's title alone:** platforms show the site's name themselves.
- **Home's description is the profile's `description`,** one sentence: About is too long for search results, which cut at about 155 characters, and shares, which cut a little later.
- **A post's description is used everywhere a summary is needed:** the meta description, the share image, the RSS summary and the search row. Never write a second summary.
- **One share image for the site and one per post,** made at build time, always in the dark theme. Nothing time-sensitive on them: platforms keep them for weeks.
- **A share image's alt text is the text it shows,** from a template in the content.
- **The RSS feed stays even with no posts:** an empty feed is valid, and a subscriber never hits an error.
- **What isn't built isn't listed:** drafts and a missing Writing leave the sitemap, the structured data and the 404's suggestions too.
- **The CV keeps its two addresses,** `/cv.pdf` and `/cv.md`. Links to them save the file under the author's name, from the template in the content. Vercel sends every file with a `filename` in `Content-Disposition`, which browsers prefer over a link's `download`, so the starter's `vercel.json` sends these two with plain `inline`.
- **`theme-color` follows the colour scheme,** and matches the photo viewer while it is open on a phone.
