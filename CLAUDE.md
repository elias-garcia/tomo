# CLAUDE.md

Tomo, a CV and blog theme for Astro: Home (a CV) and a blog (Writing). Its owner builds and maintains it; issues from anyone else are bug reports and suggestions. The content in this repository is a sample until a site built on the theme replaces it with its own: the author's name and every other fact about them come from the content, never from this file or the code. The site's domain is a setting, `url` in `src/site.config.ts`, with the theme's other settings. `README.md` says how the project is set up and how content is added.

## Sources of truth

- **The canvas** is the design: https://claude.ai/artifact/UYSfmAsQTtNeTdwf3VLVxH. Its boards show how every page and component looks, in both themes and at each width; the notes beside them say how things behave and why. Before any UI work, read the board and its notes, and take sizes from the board.
- `src/styles/tokens.css`: the shared design values, except the accent's, which are generated into `src/styles/accent.css` (see Code).
- `.claude/rules/`: the rules for one kind of work each (styles, accessibility, content, page metadata, the CV). They load with the files they cover.
- The `modern-web-guidance` skill: general web platform practice. This file does not repeat it.
- The Astro docs, through the `astro-docs` MCP server. Before building anything Astro is involved in, find how Astro does it and what that covers. Its documented way always wins over our plan; never work around it. If the docs don't cover the case, ask.

The canvas wins on design, this file and the rules win on engineering, and all of them win over the skill. When anything is ambiguous or missing, ask; never assume.

Rebuild a board as components; never paste its markup. Markup follows the HTML specification, even where a board does something else: keep the design's look, not its markup.

Newer web features are fine as progressive enhancement. The site must work without them. No polyfills.

## Design principles

For anything the canvas doesn't show yet:

- **One column, quiet by default.** Grey for context, near-black for the thing itself. No cards unless the content is something you can open.
- **One of each.** Each job has exactly one component. Search for an existing component, layout, utility or style before writing one; something new joins the canvas's components first, never as an inline variant.
- **The accent means state:** the current page, the selected chip, links inside text, the title you're pointing at. Buttons stay neutral.
- **A link only goes somewhere.** A row or card is a link only if it has a real destination; otherwise it is plain and not interactive.
- **Accessible and semantic first.** Real HTML elements and a keyboard path for everything.

## Verify before finishing

`npm run format && npm run lint && npm test && npm run build && npm run check:html`

- Also run `npm run check:a11y` when a change touches what a visitor sees.
- The build prints the CV with the Chromium that `npm install` brings.
- Lighthouse and the link checks run in CI only. Run Lighthouse here (`npm run check:lighthouse`, after a build) only to look into a failure there.

## Principles

- Quality over speed. Choose the solution a careful senior engineer would approve in review. No shortcuts.
- No speculative design. Build for current requirements only: no abstractions, configuration or extension points "for later".
- No workarounds. Never use type assertions (`as X`; `as const` is fine), `!`, `any`, `@ts-ignore`, `@ts-expect-error` or `eslint-disable`, and never relax `tsconfig.json` or the ESLint config to make code pass. If blocked, stop and report.
- Functional only: no classes, no `this`. Use `type`, never `interface`.
- Code says what; comments say why. Comment only what is specific to that place and the code can't show; a reason that applies more widely is a rule in `.claude/rules/`. Keep comments true. Descriptive names, no abbreviations, no `_` prefixes.
- No `.js`, `.cjs` or `.mjs` files. TypeScript where supported, otherwise JSON or YAML.
- Everything in English: code, UI text, commits, docs.

## Code

- Astro with static output, TypeScript, MDX and plain CSS. No UI framework and no CSS framework.
- Static first, and readable without JavaScript: scripts enhance HTML that already works. Use native elements (`<details>`, `<dialog>`, `popover`) where they can match the design.
- Interactivity is a vanilla `<script>` in its component, finding its elements through `data-*` attributes. Logic that doesn't need the DOM is a module in `src/lib/` with unit tests beside it.
- Page transitions are the browser's own, in CSS. Never add `<ClientRouter />`.
- A Content-Security-Policy is on, and it isn't applied in `npm run dev`: check anything that loads a script, a style or another origin with a build. Never put an `is:inline` script in the body. Code that must run or apply before the first render is a string in `src/lib/inline-code.ts`: a script is a `head-inline` script injected in `astro.config.ts`, which Astro hashes into the policy; it runs on every page, the CV print page included, so one meant for some pages checks a mark the layout sets. A style is `is:inline` in the layout's `<head>`, with its hash in `astro.config.ts`'s `styleDirective`.
- The build is a snapshot. Never render the current time, the current year or anything relative to "now" into HTML: ship a stable fallback and let a script fill it in.
- Use the collections' generated types; don't redeclare them. Collections come back in no fixed order, so always sort.
- Images go through `astro:assets`. Dates, units and other locale-dependent values are formatted with `Intl`.
- No trailing slash. Build the addresses of pages and generated files with `routes` (`src/lib/routes.ts`), never by hand.
- Every page sets its `<title>`, description, canonical address and share data through the base layout.
- The accent's five tokens are written to `src/styles/accent.css` (not in git) from the `accent` setting by an integration (`src/lib/accent-file.ts`) each time Astro builds or the dev server starts or restarts; `astro preview` serves `dist/` as built, and `npm run generate:accent` writes the file without Astro. The favicon and app icons are drawn from these tokens: change the setting, never that file.

## Content

- `src/content/` is the single source of content, the interface's text included (in `src/content/interface/`). Never hardcode copy in a component or duplicate it in another file.
- Never hardcode the profile: the name, role, location and contact links come from `profile.yaml` everywhere.
- Never store what can be derived, like topic counts or reading time.
- The design doesn't specify content: every name, date, text and count on the canvas is an example. Match structure and styling, never the words. A design change never edits `src/content/`.
- Never edit the link previews' saved data (`src/assets/link-previews/`) by hand; commit what a build changes in it.
- Never invent facts, numbers or links about anyone or anything real; leave a clear TODO where one is missing. While this repository holds the sample, its person, companies and projects are made up (`README.md` says so), and the made-up projects link to `example.com`. What the sample says about anything real, like Astro, must be true.

## Process

- Build only what the issue asks. If it needs a decision it doesn't make, ask.
- Write issues with the `write-issue` skill.
- Committing, pushing and deploying always need an explicit ask. Pushing to `main` deploys to production.
- Changes reach `main` through a pull request.
- Conventional commits, one logical change per commit.
- New dependencies only when the task needs them. Always install the latest version.
- No secrets in the repo, and no third-party scripts without a clear reason.
- Vercel builds and deploys the site from GitHub, previews included; GitHub Actions only runs the checks. Vercel's build image lacks only NSS of the system libraries Chromium needs, so its build installs `nss` (`vercel.json`).
