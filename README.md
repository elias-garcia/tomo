# [example.com](https://example.com)

<a href="https://example.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/home-light.png">
    <img src=".github/readme/home-light.png" alt="The home page of the site: a photo, a name, a short About and a list of jobs, in one column." width="840">
  </picture>
</a>

The personal site of Léa Moreau: a CV on the home page and a blog. Built with [Astro](https://astro.build) as a static site, with TypeScript, MDX and plain CSS.

<a href="https://pagespeed.web.dev/analysis?url=https://example.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/readme/lighthouse-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/readme/lighthouse-light.png">
    <img src=".github/readme/lighthouse-light.png" alt="Lighthouse mobile scores for the site: 100 in Performance, Accessibility, Best practices and SEO. First Contentful Paint 0.9 s, Largest Contentful Paint 1.2 s, Total Blocking Time 0 ms, Cumulative Layout Shift 0, Speed Index 1.3 s." width="840">
  </picture>
</a>

Lighthouse scores 100 on mobile and desktop, and CI runs it on every page on every pull request.

## Requirements

- Node 26
- Google Chrome, which prints the CV to PDF during the build

## Getting started

```sh
npm install
npm run generate:cv   # prints public/cv.pdf, which the dev server needs once
npm run dev
```

## Commands

| Command                          | What it does                                                                            |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| `npm run dev`                    | Starts the dev server                                                                   |
| `npm run build`                  | Writes the accent, fetches link previews, type-checks, prints the CV and builds `dist/` |
| `npm run generate:accent`        | Writes the accent palette's colours into `tokens.css`; commit what it changes           |
| `npm run generate:link-previews` | Fetches the link cards' title, image and site from their pages; commit what it changes  |
| `npm run generate:cv`            | Prints the CV to `public/cv.pdf`; fails if it passes two pages                          |
| `npm run format`                 | Formats with Prettier                                                                   |
| `npm run lint`                   | Lints with ESLint                                                                       |
| `npm test`                       | Runs the unit tests                                                                     |
| `npm run check:html`             | Validates the built pages                                                               |
| `npm run check:a11y`             | Checks every page and state with axe, in both themes                                    |
| `npm run check:lighthouse`       | Runs Lighthouse on every page; CI runs it on every pull request                         |
| `npm run check:lighthouse:open`  | Opens the last Lighthouse report                                                        |

Before pushing, run `npm run format && npm run lint && npm test && npm run build && npm run check:html`, and `npm run check:a11y` when the change touches what a visitor sees.

## Where things live

- `src/content/`: all content.
  - `profile.yaml`: the profile.
  - `work/`, `projects/`, `speaking/`, `teaching/`, `education/`: Home's sections, one MDX file per entry.
  - `writing/`: the blog's posts.
  - `interface/`: the interface's text, one file per part of the site.
- `src/assets/`: images used by entries and posts.
- `src/site.config.ts`: site settings.
- The design is a canvas, linked in `CLAUDE.md`: boards for how it looks, notes for how it behaves.
- `.claude/rules/`: the rules for styles, accessibility, content, page metadata and the CV.
- `CLAUDE.md`: the engineering rules.

## Editing the profile

Everything about you on the site comes from `profile.yaml`:

- `name`, `role`, `city`, `country` (a two-letter code, like `PT`) and `timezone`.
- `openToWork`: shows "Open to work" on Home.
- `description`: one sentence about you, for Home in search results and link previews. Keep it under about 155 characters, where search results cut it. It repeats About's years, so update both together.
- `about`: About's paragraphs, on Home and in the CV.
- `skills`: groups of skills, each a `label` and one line of `text`. Only the CV shows them.
- `contact`: the links on Home and in the CV. Search uses the email one, so keep a `mailto:` link.
- The interface's templates fill in `{name}` themselves, like the page title (`pageTitle` in `interface/layout.yaml`) and the CV's file name (`file` in `interface/cv.yaml`): change their wording, never type the name in.

Use straight apostrophes (`'`) here and in Home's entries: the CV prints them, and the build fails if a curly one reaches the PDF, where it reads as a different character.

## Adding a Home entry

Add an MDX file to the section's folder. The frontmatter holds the facts and the body is the description.

```mdx
---
date: 2024-02 # work and education use start and end instead; end can be "now"
title: Talk title
subtitle: Event, city # the grey line under the title
link: https://example.com/talk # optional
images: # optional: 1 to 3 photos, or one link card (attachment), never both
  - src: ../../assets/photo.jpg
    alt: What the photo shows
---

The description: paragraphs, bulleted lists, **bold**, _italic_ and links.
```

- Work entries also need `place` ("Remote", "On-site, Lyon") and take no `link`.
- A description with anything else (a heading, a numbered list, code) fails the build.
- A link card is `attachment: { href: https://… }`; run `npm run generate:link-previews` to fetch its title and image.
- `cv: false` keeps an entry on the site but out of the CV. The CV must fit two pages and is full, so a new entry may need it, or something else shortened.
- A section with no entries isn't shown.

## Writing a post

Add an MDX file to `writing/`. Its name is the post's address: `rebuilding-this-site.mdx` is `/writing/rebuilding-this-site`.

```mdx
---
title: Rebuilding this site
description: One sentence, shown under the title and in search.
date: 2026-12-01
topic: Design engineering
draft: true # shows only in npm run dev; remove it to publish
---

Markdown: headings, lists, tables, quotes, links, footnotes[^1] and code blocks.

[^1]: Notes go to the end of the post.
```

- Besides Markdown, a post can use `<Figure caption="…">`, `<Note>` and `<Quote>`, and highlight a code line with `// [!code highlight]`.
- `prose.mdx` is a draft with every element a post can use: open `/writing/prose` in `npm run dev`.
- Topics aren't case sensitive.
- The reading time, the RSS feed, the share image and the post's Markdown copy are made at build time.
- Writing appears in the header and on Home with the first published post. Then replace the last sentence of the profile's `description` with "Now I write about AI and software engineering.", and turn search back on (`search: true` in `src/site.config.ts`).

## Site settings

In `src/site.config.ts`:

- `search` (on or off; off until the first post is published): the search button, ⌘K and the search dialog. Off, they're left out of the build; with no published posts as well, there's no header at all, since it would only hold the logo.
- `accent` (`"indigo"` by default): the accent colour, any of Tailwind's 17 colour palettes (`"emerald"`, `"rose"`…). The build writes its shades into `tokens.css` and draws the logo, the favicon and the app icons in it. Run `npm run generate:accent` to see a change in `npm run dev`.

## Deploying

GitHub Actions runs every check on each pull request and on `main`, then deploys to Vercel: a preview for a pull request, production for `main`. Vercel only hosts what GitHub Actions builds: its own builds can't run Chrome, so its Git deploys are off (`vercel.json`).
