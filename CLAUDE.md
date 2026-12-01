# CLAUDE.md

A personal site: Home (a CV: about, work, projects, talks, teaching, education, contact) and a blog (Writing). The author's name, domain and every other fact about them come from the content, never from this file or the code.

## Sources of truth

- `DESIGN.md`: the design's rules. Read the relevant section before any UI work. The design itself is the canvas linked in its intro: read a board to see a page, and rebuild it as components, never paste its markup.
- `src/styles/tokens.css`: the shared design values. A value only one component uses lives at the top of that component's styles.
- The `modern-web-guidance` skill: general web platform practice (HTML, CSS, accessibility, performance). This file does not repeat it.
- The Astro docs, through the `astro-docs` MCP server. Astro changes between major versions: check the docs before using an Astro API.

When they disagree, `DESIGN.md` wins on design, this file wins on engineering and tooling, and both win over the skill. When anything is ambiguous or missing, ask; never assume.

Markup follows the HTML specification, even where a board on the canvas does something else: keep the design's look, not its markup.

**Browser support:** newer web features are fine as progressive enhancement. The site must work without them. No polyfills.

## Stack

- Astro 7 with static output, TypeScript (`astro/tsconfigs/strictest`), MDX, plain CSS with no framework.
- Font: Inter through Astro's Fonts API (DESIGN.md §2.2); static Inter files for the CV PDF.
- Icons: Tabler through `@tabler/icons-astro`, brand marks included.
- ESLint, Prettier, html-validate, Playwright + axe, Lighthouse CI.
- GitHub Actions: `ci.yml` runs every check on pull requests and on `main`, with Lighthouse and the internal links and anchors (lychee), then deploys; `links.yml` checks the links to other sites on the first of each month.
- Node 26, pinned with `engines.node`.
- Vercel hosts what GitHub Actions builds (`vercel deploy --prebuilt`): its own builds can't run Chrome, which prints the CV, so `vercel.json` turns off its Git deploys. Once the checks pass, a pull request gets a preview (GitHub shows it on the PR as a deployment to the `preview` environment) and `main` deploys to production. The build is plain static files in `dist/`, with no adapter.

## Verify before finishing

`npm run format && npm run lint && npm test && npm run build && npm run html`

`test` runs the unit tests (`src/lib/*.test.ts`, Node's own test runner); `build` writes the accent into `tokens.css` (`npm run accent`), fetches the link previews (`npm run previews`), type-checks with `astro check`, prints the CV PDF (`npm run cv`, which needs Google Chrome) and builds the site; `html` validates the built pages against the HTML specification (html-validate's `standard` preset).

When a change touches what a visitor sees (markup, styles, content, an interactive state), also run `npm run a11y`: axe on every page and state, in both themes and at three widths.

CI runs all of these on every pull request, with the two checks that only run there: Lighthouse (`npm run lighthouse`, one run per page) and the internal links and anchors. Run Lighthouse here (after `npm run build`) only to look into a failure there.

## Principles

- Quality over speed. Choose the solution a careful senior engineer would approve in review, even when it takes longer. No shortcuts.
- No speculative design. Build for current requirements only: no abstractions, configuration or extension points "for later".
- Reuse before creating. Search for an existing component, layout, utility or style before writing a new one.
- No workarounds. Never use type assertions (`as X`; `as const` is fine), `!`, `any`, `@ts-ignore`, `@ts-expect-error` or `eslint-disable`, and never relax `tsconfig.json` or the ESLint config to make code pass. If blocked, stop and report.
- Functional only: no classes, no `this`. Use `type`, never `interface`.
- Code says what; comments say why. Try a clearer name or a smaller function first; comment only what the code can't show (a browser quirk, a DESIGN.md rule), and keep comments true. Descriptive names, no abbreviations, no `_` prefixes.
- No `.js`, `.cjs` or `.mjs` files. TypeScript where supported, otherwise JSON or YAML.
- Everything in English: code, UI text, commits, docs.

## Architecture

```
src/
  assets/       # images processed by astro:assets
  components/   # .astro components, one per file, PascalCase; mdx/ holds the prose and MDX ones
  layouts/      # page shells
  pages/        # routes and static endpoints
  content/      # YAML data, MDX entries (work/, projects/, speaking/, teaching/, education/) and MDX posts (writing/)
  lib/          # TypeScript utilities
  styles/       # tokens.css, global.css
  content.config.ts
public/         # files served as-is (cv.pdf is printed there)
DESIGN.md       # the design's rules
```

- Static first, and readable without JavaScript: scripts enhance HTML that already works. Use native elements (`<details>`, `<dialog>`, `popover`) where they can match the design; where they can't, content renders visible and the script collapses it.
- Interactivity is a vanilla `<script>` in its component, finding its elements through `data-*` attributes. What a script works out without the DOM (search matching, gesture maths) is a module in `src/lib/` with unit tests beside it. A concern that stands on its own (zoom, the status bar, the history entry) is a module there too. No custom element classes and no UI framework. Scripts that must set page state before the first render are tiny `is:inline` scripts in `<head>` that fall back cleanly without the API.
- Page transitions are the browser's cross-document View Transitions, in CSS. Never add `<ClientRouter />`.
- A Content-Security-Policy is on (`security.csp` in `astro.config.ts`, headers in `vercel.json`): anything loaded from another origin is blocked until the policy allows it. Astro hashes the scripts and styles it processes, not `is:inline` ones: those only run from `<head>`, ahead of the policy's `<meta>`, so never put one in the body. The policy isn't applied in `npm run dev`: check with a build.
- The build is a snapshot. Never render the current time, the current year or anything relative to "now" into HTML: ship a stable fallback and let a script fill it in.
- Every content file is a collection with a schema in `content.config.ts`. Use the generated types (`CollectionEntry<'writing'>`); don't redeclare them.
- Collections come back in no fixed order, so always sort, newest first, then by title: posts and entries by their `date`, work and education by their `start`.
- Generated files (CV, RSS, post Markdown, the favicon and app icons, the web app manifest…) are static endpoints in `src/pages/`.
- Images go through `astro:assets`. Component props are declared with `type Props`. Dates, money, units (like file sizes) and other locale-dependent values are formatted with `Intl`; plain counts are not.

## Design in code

- Tokens only: no raw colours, sizes, radii, durations or z-indexes in a component's rules. Shared values come from `tokens.css`. A value only one component uses is a custom property declared at the top of that component's root rule (with a comment when its why isn't obvious) and used through `var()`; when a second component needs it, it moves to `tokens.css`. Three kinds of value stay in `tokens.css` even with one user: every colour, the members of a scale (type, spacing, the page's layers; stacking inside one component is declared there), and anything used outside the component's own subtree (a `::view-transition-*` pseudo-element, a value a script reads from the root). Font-size tokens are in `rem` (the design's px value divided by 16), and elements that hold text get a minimum size, not a fixed height.
- Type, wrapping and spacing: the rules are DESIGN.md §2.2 and §2.3. In code: font-size tokens only (`--text-code` is code blocks' own); the gaps between sections and blocks live on the parent (`gap` on a flex or grid container), so headings and blocks carry no outer margins, except in prose, which uses its rhythm of margins; page-level gaps only through `--space-page`, `--space-section` and `--space-footer`.
- Motion: the rules are DESIGN.md §2.5. In code: `--dur-move` and `--dur-quick` with `--ease-settle` and `--ease`, never raw values (an element that opens and closes carries the quick one at rest and the move one when open); a new block gets an arrival step (`class="enter"` and `--i`, or `arrivalStep` on `Section` and `Prose`), and a new page passes its last step to the base layout; menus use a transition and `@starting-style`, never keyframes; gestures set transforms on the moving element, never through a CSS variable on a parent.
- Phones: the rules are DESIGN.md §2.9. In code: every hover style sits in `@media (hover: hover) and (pointer: fine)`; press states use `:active` alone, with no touch listener added for them; `100svh` for the page shell and `dvh` for open dialogs, never `100vh`; `--page-start` and `--page-end` for the notch. Device emulation shows none of this; only a real phone does.
- Styles live in each component's scoped `<style>`. Global CSS only for tokens, reset and base element styles (the links' focus shape and the dialogs' shared shell are base styles). In nested CSS, Astro scopes a nested selector that starts with `&` followed by anything but a space (`&:hover`, `& > .x`, `& + .x`, `&:hover .x`) or ends in `&` (`.parent &`): a bare `.x` or `& .x` inside a rule stays unscoped and reaches into every component inside. Write a child combinator (or a top-level selector) for the component's own elements, and `:global()` for content that comes from elsewhere (MDX, slots).
- Icons are Tabler's (`@tabler/icons-astro`, DESIGN.md §2.7), drawn only by `Icon.astro`: `<Icon name="…" />` with the Tabler name. A new icon is a lookup on tabler.io/icons (a brand mark too: no second icon set), an import in `Icon.astro` and a row in §2.7's table; never draw one by hand or inline an `<svg>` in a component. Style an icon from its parent through a class.
- Check both themes for every change, and colour changes with forced colours emulated too (DESIGN.md §6): a state must never rely on a fill alone. System colour keywords (`CanvasText`, `Highlight`…) are the one exception to tokens only, and only inside `@media (forced-colors: active)`.
- Links: the three styles are DESIGN.md §3, Links. In code: `TextLink` inside a sentence, the base `a` style for a title that leads somewhere, `QuietLink` for navigation (see-more, back link, Subscribe). The header nav and a post's topic draw the quiet style in place, for the bar's hit areas and the metadata line's wrapping; nothing else restyles a link in place.
- Links to other websites and the RSS feed open in a new tab (`linkTarget()` in `src/lib/links.ts`). Pages on this site, downloads and `mailto:` links don't.

## Content

- `src/content/` is the single source of content. Never hardcode copy in components or duplicate it in another file. Each post and each Home entry is one file with its metadata in the frontmatter. Interface text lives there too, one file per part of the site, each read through its getter in `src/lib/content.ts`; sentences with a variable part are templates filled with `fill()`.
- Never store what can be derived, like topic counts or reading time.
- Never hardcode the profile: the name, role, location and contact links come from the profile in `site.yaml` everywhere (page titles, footer, CV, download file names, the web app manifest, JSON-LD, share images). No `<title>` inside SVG icons.
- The design doesn't specify content (DESIGN.md, Design and content): every name, date, text and count on the canvas is an example. Match structure and styling, never the words; don't check our content against the design or report mismatches. A design change never edits `src/content/`; only a change to the data's shape (a field added, renamed or removed) comes with its migration.
- Topics are not case sensitive (`AI` and `ai` are one topic); the label is the newest post's spelling.
- Every Home section but Writing is a folder of MDX entries, drawn by one `Entry` component (DESIGN.md, Entry): the frontmatter holds the facts, the body is the description, rendered with `<Content components={{ a: Link, ul: UnorderedList }} />`. A description holds paragraphs, bulleted lists, bold, italic and links only; the build fails on anything else (`src/lib/mdast-entry-description.ts`). Work passes `collapsible`.
- Entry fields: every entry has a `title`, an optional `subtitle`, and optionally 1–3 `images` (`{ src, alt }`, files in `src/assets/` cropped to 16:9 by the author) or an `attachment` (`{ href, title?, image?, site? }`), never both. Projects, talks and courses have one `date` and an optional `link`; jobs have `start`, `end` and a required `place`, and no `link`; education has `start`, `end` and an optional `link`. A `link` is a page on this site (`/…`, no arrow) or on another (`https://…`, with ↗). Dates are `YYYY` or `YYYY-MM` (a month orders entries from the same year); `end` can be `now`. `cv: false` keeps an entry out of the CV PDF and `/cv.md`. The schemas (`content.config.ts`) are `.strict()`: a field a section doesn't have, four photos, photos with an attachment, or an end before its start fails the build. The profile, with `skills` (the CV's groups, each a label and one line), stays in `site.yaml`.
- Site settings live in `src/site.config.ts`, not in the profile: `search` (default `true`) and `accent` (default `"indigo"`). New site-wide options go here, never in the profile.
  - `search`: the base layout reads it and passes it down. With it off there's no search button, no ⌘K and no search dialog; with no posts too, there's no header at all (DESIGN.md §3, Header).
  - `accent`: the accent palette, one of Tailwind's 17 (DESIGN.md §2.1); anything else fails the build. `npm run accent`, the build's first step, writes its five tokens into `tokens.css` as sRGB hex, and the favicon, the app icons and the share images are drawn from those. Change the setting, never those values.
- Empty sections aren't built: a Home section with no entries is left out, and with no published posts Writing, its nav item, its pages, its search group and every link to it are left out (`hasWriting` in `src/lib/sections.ts`; the RSS feed stays). DESIGN.md §8.
- A post with `draft: true` shows in `npm run dev` and is left out of the production build (its row, its page and every link to it). There's no other way to hide one: the prose reference post is a draft.
- `public/cv.pdf` is printed on every build (`npm run cv`) from `/cv/print`, a page built only for printing and in `npm run dev` (DESIGN.md, CV PDF), and isn't in git. `npm run dev` needs it once: run `npm run cv` after cloning. The print fails if the CV passes two pages, or if a parser can't read back the page's whole text, in order.
- A link attachment's card comes from its page: `npm run previews` writes `src/content/link-previews.json` and `src/assets/link-previews/`, fetching every address on every build, never in the visitor's browser, so pages make no requests to other sites. It reads the page's `og:title`, `og:image`, `og:site_name` and `og:type` (its `<title>` when there's no `og:title`); nothing in the page runs, and the image is saved with the site, never an SVG. A fetch that fails, a page that redirects to another site (a consent or sign-in page) and a page with no image for now all keep what was saved and print a warning with the address and the reason; an address never fetched renders the fallback card. Link previews never fail the build. Never edit the two outputs by hand; commit what a build changes in them.
- Don't invent facts, numbers or links. Leave a clear TODO where something is missing.

## URLs and metadata

- No trailing slash, in pages and in internal links. Build the addresses of pages and generated files with `routes` (`src/lib/routes.ts`), never by hand.
- Every page has a unique `<title>` (DESIGN.md §7), `<meta name="description">`, `<link rel="canonical">` and Open Graph tags (title, description, URL, and the share image with its alt text), set through the base layout. Posts are shared as `article`, with `article:published_time`. `og:title` is the page's title alone; the site's name goes in `og:site_name`.
- JSON-LD: `WebSite` on Home (name and URL, so search results can name the site); `Person` on Home (name, jobTitle, sameAs GitHub/LinkedIn/X, `address` from the profile's location); `BlogPosting` on posts (author, datePublished, about/topic).
- Each post has a Markdown version at `/writing/<slug>.md`, generated from the same MDX with custom components stripped, and a `<link rel="alternate" type="text/markdown">` to it. Other pages have none.
- RSS through `@astrojs/rss`, with the same posts as the Writing page (drafts only in `npm run dev`); the feed isn't styled (browsers are removing XSLT). Sitemap through `@astrojs/sitemap`. `robots.txt` explicitly allows AI crawlers (GPTBot, ClaudeBot, PerplexityBot…).
- Unknown paths return a real 404 status (`src/pages/404.astro`, served by the host): never a redirect to Home, never a 200. The site's analytics log them: page views record the requested path and the referrer.
- Redirects are in the host config: `/projects` and `/projects/*` go to `/#projects`. If Writing empties after it had posts, add a redirect from `/writing` to `/` there while it stays empty.

## Process

- Committing, pushing and deploying always need an explicit ask. Pushing to `main` deploys to production.
- Before committing, run the `reviewer` agent (`.claude/agents/reviewer.md`) on the changes, unless the commit only changes documents (this file, `DESIGN.md`). Fix every "must fix" finding, or explain why not.
- Changes reach `main` through a pull request, so CI has run on them, and CI runs again on `main` before it deploys.
- Conventional commits, one logical change per commit.
- New dependencies only when the task needs them. Always install the latest version.
- No secrets in the repo, and no third-party scripts without a clear reason.
