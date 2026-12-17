# Tomo

A minimal CV and blog theme for [Astro](https://astro.build): a one-column CV on the home page, a blog, and a CV in PDF and Markdown made at build time. Static, with TypeScript, MDX and plain CSS, and no UI or CSS framework.

**Demo:** [tomo-theme.vercel.app](https://tomo-theme.vercel.app)

<a href="https://tomo-theme.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/home-light.png">
    <img src=".github/readme/home-light.png" alt="The demo's home page in a browser window: an avatar, a name, a short About and a list of jobs, in one column; opens the demo." width="840">
  </picture>
</a>

- **Home is the CV:** about, work, projects, writing, any sections you define (the sample has speaking and education) and contact, each from its own content files.
- **Writing:** posts in MDX with topics, an RSS feed, share images and a Markdown copy of each post.
- **CV downloads:** a two-page PDF and a Markdown file, printed from the same content as Home.
- **Light and dark:** follows the visitor's colour scheme.
- **Search:** optional, with a keyboard shortcut.
- **One accent colour:** any of Tailwind's 17 palettes; the logo's `currentColor` parts follow it.
- **Checked in CI:** HTML validation, accessibility with axe and Lighthouse on every page.

<a href="https://pagespeed.web.dev/analysis?url=https://tomo-theme.vercel.app">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/lighthouse-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/lighthouse-light.png">
    <img src=".github/readme/lighthouse-light.png" alt="Lighthouse mobile scores for the demo: 100 in Performance, Accessibility, Best practices and SEO. First Contentful Paint 0.9 s, Largest Contentful Paint 1.5 s, Total Blocking Time 0 ms, Cumulative Layout Shift 0, Speed Index 0.9 s; runs PageSpeed Insights on the demo." width="840">
  </picture>
</a>

The demo scores 100 in Lighthouse, and CI runs Lighthouse on every pull request.

The content in the starter is a sample: a fictional engineer, with made-up companies and projects.

## Requirements

- Node 26 or later
- On Linux, the system libraries Chromium needs: on Debian or Ubuntu, `npx playwright install-deps chromium` installs them

## Getting started

Tomo comes as two parts, like [Starlight](https://starlight.astro.build): the [`astro-tomo`](https://www.npmjs.com/package/astro-tomo) package, an Astro integration that holds the whole theme, and a starter site that holds only what is yours.

### Starting a site from the starter

```sh
npm create astro@latest -- --template elias-garcia/tomo/starter
cd <your-site>
npm run dev
```

The starter installs the theme from npm. Its sample content shows every part of the theme: replace it with your own.

### Adding the theme to an existing Astro site

The theme makes the whole site: it adds every page, so it suits a site that is to become a Tomo site.

1. Approve Chromium's install script in your `package.json`, since the build prints the CV with it (see [Deploying](#deploying)):

   ```json
   "allowScripts": {
     "@playwright/browser-chromium": true
   }
   ```

2. Install the package, in a site on Astro 7.4.14 or a later Astro 7:

   ```sh
   npm install astro-tomo
   ```

3. Add the integration to the site's Astro config (`astro.config.ts` or `astro.config.mjs`), with the site's address and the theme's settings (see [Site settings](#site-settings)):

   ```ts
   import { defineConfig } from "astro/config";
   import tomo from "astro-tomo";

   export default defineConfig({
     site: "https://example.com",
     integrations: [
       tomo({ search: true, accent: "indigo", font: "Inter", locale: "en-US" }),
     ],
   });
   ```

4. Take the collections from the package in `src/content.config.ts`:

   ```ts
   export { collections } from "astro-tomo/collections";
   ```

5. Add your content and your images where the theme reads them (see [Where things live](#where-things-live)): at least `src/content/profile.yaml`, `src/assets/avatar.jpg` and `src/assets/logo.svg`. The starter's `src/` is a complete example to copy from.

6. Remove the site's own pages from `src/pages/` and its favicons from `public/`: they would take the place of the theme's.

### Updating

The theme's updates come as new versions of the package, and your files are never touched:

```sh
npm install astro-tomo@latest
```

## Commands

In a site made from the starter:

| Command           | What it does                                                                                                                                  |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`     | Starts the dev server and prints the CV when it starts and each time it restarts, warning where the build would fail                          |
| `npm run build`   | Type-checks, fetches link previews, prints the CV (failing if it passes two pages, has a Type 3 font or doesn't read back) and builds `dist/` |
| `npm run preview` | Serves the last build                                                                                                                         |

An [existing Astro site that added the theme](#adding-the-theme-to-an-existing-astro-site) keeps its own scripts. There, `astro build` does everything the starter's build does except the type check. To type-check too, install `@astrojs/check` and `typescript` as dev dependencies and take the starter's `build` script:

```json
"build": "astro check && astro build"
```

## Where things live

In your site:

- `src/content/`: all content. `work/`, `projects/`, `sections/` and `writing/` are optional: a site without one has no entries there. Delete one rather than leave it empty, since Astro warns on every build about an empty folder, and restart the dev server after adding one while it runs.
  - `profile.yaml`: the profile.
  - `work/`, `projects/`: Home's Work and Projects, one MDX file per entry.
  - `sections/`: the sections after Writing, each a YAML file and a folder of the same name with its entries.
  - `writing/`: the blog's posts.
  - `interface/`: optional, your changes to the interface's text (see [Changing the interface's text](#changing-the-interfaces-text)).
- `src/assets/`: your photo, `avatar.jpg`; the logo, `logo.svg`; the images entries and posts use; and the link previews the build saves, `link-previews/`.
- `src/content.config.ts`: takes the collections from the package; leave it as it is.
- `astro.config.ts`: the site's address and the theme's settings.
- `vercel.json`: how Vercel builds and serves the site.

These are all yours. Everything else, the pages, components, styles, the CV and the share images, comes from the package and changes only when you update it. The one part of yours that follows the theme is `vercel.json`'s `installCommand`: it lists the system libraries the theme's Chromium needs, so take it from the starter when an update changes Playwright.

## Editing the profile

Everything about you on the site comes from `profile.yaml`:

- `name`, `role`, `city`, `country` (a two-letter code, like `PT`) and `timezone`.
- `openToWork`: shows "Open to work" on Home.
- `description`: one sentence about you, for Home in search results and link previews. Keep it under about 155 characters, where search results cut it.
- `about`: About's paragraphs, on Home and in the CV.
- `skills`: groups of skills, each a `label` and one line of `text`. Only the CV shows them.
- `contact`: the links on Home and in the CV. Search uses the email one, so keep a `mailto:` link.
- The interface's templates fill in `{name}` themselves, like the page title (`pageTitle` in `layout.yaml`) and the CV's file name (`file` in `cv.yaml`): change their wording (see [Changing the interface's text](#changing-the-interfaces-text)), never type the name in.

Use straight apostrophes (`'`) here and in Home's entries: the CV prints them, and the build fails if a curly one reaches the PDF, where it reads as a different character.

## Adding a Home entry

Add an MDX file to the section's folder: `work/`, `projects/` or one in `sections/`. The frontmatter holds the facts and the body is the description.

```mdx
---
date: 2024-02 # work, and sections of periods, use start and end instead; end can be "now"
title: Talk title
subtitle: Event, city # the grey line under the title
link: https://example.com/talk # optional
images: # optional: 1 to 3 photos, or one link card (attachment), never both
  - src: ../../../assets/photo.jpg # relative to this file: ../../assets/ from work/ or projects/
    alt: What the photo shows
---

The description: paragraphs, bulleted lists, **bold**, _italic_ and links.
```

- Work entries also need `place` ("Remote", "On-site, Lyon") and take no `link`.
- A description with anything else (a heading, a numbered list, code) fails the build.
- A link card is `attachment: { href: https://… }`; the build fetches its title and image into `src/assets/link-previews/`: commit what it changes there.
- `cv: false` keeps an entry on the site but out of the CV. The CV must fit two pages and is full, so a new entry may need it, or something else shortened.
- A section with no entries isn't shown.

## Adding, renaming or removing a section

About, Work, Projects, Writing and Contact are the theme's. Every other section is yours, and comes after Writing on Home and after Projects in the CV. A section is a YAML file in `src/content/sections/` and a folder of the same name beside it, with its entries:

```yaml
# src/content/sections/speaking.yaml
title: Speaking # its heading
order: 1 # its place after Writing, lowest first
entries: date # each entry has a date; "period" for a start and an end
```

- **Add one:** add its YAML file and its folder, then [add its entries](#adding-a-home-entry). It shows once it has an entry.
- **Rename one:** change its `title`. The file and folder names never show, so they can stay.
- **Remove one:** delete its YAML file and its folder. With no sections left, delete `src/content/sections/` too: Astro warns on every build about an empty one.
- An entry outside a section's folder, in a folder without a YAML file, or with a date in a section of periods (or the other way round), fails the build.
- Every entry's description shows on Home and in the CV.

## Writing a post

Add an MDX file to `writing/`. Its name is the post's address: `my-first-post.mdx` is `/writing/my-first-post`.

```mdx
---
title: My first post
description: One sentence, shown under the title and in search.
date: 2026-12-01
topic: Notes
draft: true # shows only in the dev server; remove it to publish
---

Markdown: headings, lists, tables, quotes, links, footnotes[^1] and code blocks.

[^1]: Notes go to the end of the post.
```

- Besides Markdown, a post can use `<Figure caption="…">`, `<Note>` and `<Quote>`, and highlight a code line with `// [!code highlight]`.
- `markdown-style-guide.mdx` is a published sample post that shows every element a post can use.
- Topics aren't case sensitive.
- The reading time, the RSS feed, the share image and the post's Markdown copy are made at build time.
- Writing appears in the header and on Home with the first published post.

## Changing the interface's text

The theme has all the interface's text, like the buttons, the labels and the page titles, in the package's `src/interface/`, one YAML file per part of the site. To change a text, add a file of the same name to your `src/content/interface/` with only the keys you change; every other key keeps the theme's text. Nested keys are set the same way:

```yaml
# src/content/interface/search.yaml
button: Find something
input:
  label: Find a post
```

A key the theme doesn't have stops the build, naming it. Keep the `{placeholders}` a text has: the build fails without them, and fills them in itself. The dev server picks up a file as you add, change or remove it.

## Replacing the logo

Replace `src/assets/logo.svg` with your own SVG. The header and the footer show it inline, and the build draws the favicon and the app icons from it.

- Draw the parts that should take the accent in `currentColor`, as the sample does. They follow the `accent` setting, and the dark mode in the header, the footer and the SVG favicon; the app icons and `favicon.ico` stay in the light accent. An `opacity` gives lighter shades.
- Any other colour stays as you drew it, so a logo with its own colours keeps them.
- Give the root `<svg>` a `viewBox` and no `width` or `height`: the logo is sized from its height, and the icons fit it in a square. Remove anything before the `<svg>`, like the `<?xml …?>` line some editors export.

## Changing the font

Set `font` in `astro.config.ts` to the name of a [Google Fonts](https://fonts.google.com/) family, as Google writes it, like `"Source Sans 3"`. The pages, the CV and the share images all take it from there: the build downloads the font through [Astro's Fonts API](https://docs.astro.build/en/guides/fonts/), so the repository keeps no font files.

- The family needs weights 400, 500 and 600, and an italic for the pages. Astro warns about any it doesn't have, and the build stops without a 400 or a 600, which the share images use.
- The CV and the share images use its static files, one per weight; the pages use the variable font where the family has one.
- A font with fewer characters than Inter may leave some names in a fallback font, on the pages and in the CV. The CV's print fails (in the dev server, it warns) only where that fallback is embedded in a format parsers read badly (Type 3), as macOS's system font is; on most Linux machines, CI's included, it isn't, and the print passes.

## Site settings

The site's address and the theme's settings are in `astro.config.ts`:

```ts
export default defineConfig({
  site: "https://example.com",
  integrations: [
    tomo({ search: true, accent: "indigo", font: "Inter", locale: "en-US" }),
  ],
});
```

- `site`: the site's address, an `https://` address with no path, like `"https://example.com"`; the build stops on any other. The starter's is `https://tomo-theme.vercel.app`, the theme's demo: set it to your own, since every absolute address the site publishes is built from it, the CV's website line included.
- `search`: an optional toggle for the search button, ⌘K and the search dialog. Off, they're left out of the build; with no published posts as well, there's no header at all, since it would only hold the logo.
- `accent`: the accent colour, any of Tailwind's 17 colour palettes (`"indigo"`, `"emerald"`, `"rose"`…). The theme makes its shades whenever Astro builds or starts the dev server, which restarts when the setting changes; the logo's `currentColor` parts (see [Replacing the logo](#replacing-the-logo)), the favicon and the app icons are drawn in them.
- `font`: the font of the pages, the CV and the share images (see [Changing the font](#changing-the-font)).
- `locale`: the language of the pages' `lang`, a [BCP 47 tag](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/lang) like `"en-US"`, `"es"` or `"pt-BR"`. Dates, counts, country names and the footer's clock are formatted in it; the words themselves are the content's and the interface's (see [Changing the interface's text](#changing-the-interfaces-text)).

## Turning on analytics

[Vercel Web Analytics](https://vercel.com/docs/analytics) counts cookieless page views. It's off unless the environment variable `ENABLE_VERCEL_ANALYTICS` is `true` when the site is built: then every page loads its script. `.env.example` lists the variable; copy it to `.env` to set it locally.

To turn it on for a site deployed to Vercel, enable Web Analytics in the Vercel project, add `ENABLE_VERCEL_ANALYTICS` with the value `true` to the project's environment variables, and redeploy. Turn it on only there: only Vercel serves the script, so pages served anywhere else, as by `npm run dev`, `npm run preview` and CI's checks, Lighthouse included, would request a missing file and log an error.

## Deploying

The build prints the CV with the Chromium that `npm install` brings, through the package. `allowScripts` in your `package.json` approves `@playwright/browser-chromium`'s install script, at any version, because npm skips install scripts it doesn't approve and that one downloads Chromium. To build on a host other than Vercel, check that Chromium can run in its build step; on Debian or Ubuntu, `npx playwright install-deps chromium` installs what it needs.

To deploy to Vercel, import your site's repository as a new project in Vercel, which connects it to GitHub. No secrets are needed. From then on Vercel builds and deploys every push to `main` (production), and every push to another branch and every pull request (a preview). Vercel's build runs `npm run build`. Its build image (Amazon Linux 2023) has the system libraries Chromium needs except NSS, so `vercel.json`'s install command installs `nss` with `dnf` before `npm ci`. It builds on the newest Node major it offers that `engines.node` allows.

## Working on the theme

This repository is an npm workspace of two parts:

- `packages/astro-tomo/`: the theme, published as the `astro-tomo` package. `index.ts` is the integration: it adds the pages in `src/pages/` and everything else the theme needs. Its unit tests are beside the modules they test, in `src/lib/`.
- `starter/`: the starter site, with the sample content. It's what the demo deploys and what `npm create astro` copies.

`npm install` at the root installs both, with the starter using the package from `packages/astro-tomo/`. These commands run at the root:

| Command                         | What it does                                                                  |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `npm run dev`                   | Runs the starter's dev server                                                 |
| `npm run build`                 | Type-checks the package and the starter, then builds the starter into `dist/` |
| `npm run format`                | Formats with Prettier                                                         |
| `npm run lint`                  | Lints with ESLint                                                             |
| `npm test`                      | Runs the package's unit tests                                                 |
| `npm run check:html`            | Validates the built pages                                                     |
| `npm run check:a11y`            | Checks every page and state with axe, in both themes                          |
| `npm run check:lighthouse`      | Runs Lighthouse on every page; CI runs it on every pull request               |
| `npm run check:lighthouse:open` | Opens the last Lighthouse report                                              |

Before pushing, run `npm run format && npm run lint && npm test && npm run build && npm run check:html`, and `npm run check:a11y` when the change touches what a visitor sees.

GitHub Actions runs every check on each pull request and on `main`; it doesn't deploy. Every one of its jobs that needs Node runs on the version in `.node-version`, the lowest Node major Tomo supports, so later majors aren't tested. Raising that lowest major is a deliberate change to `.node-version`, every `engines.node` and the `@types/node` majors in the `package.json` files, and "Requirements" above, together. `playwright` and `@playwright/browser-chromium` only work at the same version, so update them together: `playwright` is in the package and at the root, `@playwright/browser-chromium` only in the package.

Vercel deploys the demo from this repository, with `starter` as the project's root directory: it reads the starter's `vercel.json` and runs the starter's `npm run build`, as it would for a site of your own. A production deploy doesn't wait for GitHub Actions: Vercel's build runs `npm run build` only, none of the other checks.

Every pull request from a branch in this repository, once it's out of draft, also gets a review from Claude (`.github/workflows/review.yml`): its findings come as inline comments, or as one summary comment when there are none, and it follows `REVIEW.md`. It never approves, requests changes, pushes or merges. It needs the `CLAUDE_CODE_OAUTH_TOKEN` repository secret, made with `claude setup-token`, so it runs on that Claude subscription. Without it, as in a fresh fork and on Dependabot's pull requests, the review is skipped. It's also skipped on a pull request that changes `review.yml`, since Claude's action only runs the workflow as it is on the default branch. Both of these skips say why in a notice on the run's summary, and a review that ends without running Claude fails.

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md): open an issue first; once it's agreed, the maintainer may build it, or you can offer to on the issue.

## License

Tomo is released under the [MIT License](LICENSE). One part comes from elsewhere and keeps its own license, with its text beside it: the `modern-web-guidance` skill in `.agents/skills/`, under the [Apache License 2.0](.agents/skills/modern-web-guidance-LICENSE).
