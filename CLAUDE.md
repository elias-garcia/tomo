# CLAUDE.md

A personal site: Home (a CV) and a blog (Writing). The author's name, domain and every other fact about them come from the content, never from this file or the code. `README.md` says how the project is set up and how content is added.

## Sources of truth

- `DESIGN.md`: the design's rules. Read the relevant section before any UI work. The design itself is the canvas linked in its intro: read a board to see a page, and rebuild it as components, never paste its markup.
- `src/styles/tokens.css`: the shared design values.
- The `modern-web-guidance` skill: general web platform practice. This file does not repeat it.
- The Astro docs, through the `astro-docs` MCP server. Check them before using an Astro API.

`DESIGN.md` wins on design, this file wins on engineering, and both win over the skill. When anything is ambiguous or missing, ask; never assume.

Markup follows the HTML specification, even where a board on the canvas does something else: keep the design's look, not its markup.

Newer web features are fine as progressive enhancement. The site must work without them. No polyfills.

## Verify before finishing

`npm run format && npm run lint && npm test && npm run build && npm run check:html`

- Also run `npm run check:a11y` when a change touches what a visitor sees.
- The build needs Google Chrome, which prints the CV.
- Lighthouse and the link checks run in CI only. Run Lighthouse here (`npm run check:lighthouse`, after a build) only to look into a failure there.

## Principles

- Quality over speed. Choose the solution a careful senior engineer would approve in review. No shortcuts.
- No speculative design. Build for current requirements only: no abstractions, configuration or extension points "for later".
- Reuse before creating. Search for an existing component, layout, utility or style before writing a new one.
- No workarounds. Never use type assertions (`as X`; `as const` is fine), `!`, `any`, `@ts-ignore`, `@ts-expect-error` or `eslint-disable`, and never relax `tsconfig.json` or the ESLint config to make code pass. If blocked, stop and report.
- Functional only: no classes, no `this`. Use `type`, never `interface`.
- Code says what; comments say why. Comment only what the code can't show, and keep comments true. Descriptive names, no abbreviations, no `_` prefixes.
- No `.js`, `.cjs` or `.mjs` files. TypeScript where supported, otherwise JSON or YAML.
- Everything in English: code, UI text, commits, docs.

## Code

- Astro with static output, TypeScript, MDX and plain CSS. No UI framework and no CSS framework.
- Static first, and readable without JavaScript: scripts enhance HTML that already works. Use native elements (`<details>`, `<dialog>`, `popover`) where they can match the design.
- Interactivity is a vanilla `<script>` in its component, finding its elements through `data-*` attributes. Logic that doesn't need the DOM is a module in `src/lib/` with unit tests beside it.
- Page transitions are the browser's own, in CSS. Never add `<ClientRouter />`.
- A Content-Security-Policy is on, and it isn't applied in `npm run dev`: check anything that loads a script, a style or another origin with a build. Never put an `is:inline` script in the body.
- The build is a snapshot. Never render the current time, the current year or anything relative to "now" into HTML: ship a stable fallback and let a script fill it in.
- Use the collections' generated types; don't redeclare them. Collections come back in no fixed order, so always sort.
- Images go through `astro:assets`. Dates, units and other locale-dependent values are formatted with `Intl`.
- No trailing slash. Build the addresses of pages and generated files with `routes` (`src/lib/routes.ts`), never by hand.
- Every page sets its `<title>`, description, canonical address and share data through the base layout.
- Styles: tokens only, in each component's scoped `<style>`. The rules are in `.claude/rules/styles.md`.
- The accent's five tokens in `tokens.css` are written by `npm run generate:accent` from the `accent` setting, and the favicon and app icons are drawn from them: change the setting, never those values.

## Content

- `src/content/` is the single source of content, the interface's text included (in `src/content/interface/`). Never hardcode copy in a component or duplicate it in another file.
- Copy is stored as whole phrases with placeholders, never as fragments. Symbols, typographic marks and code keywords aren't copy.
- Never hardcode the profile: the name, role, location and contact links come from `profile.yaml` everywhere.
- Never store what can be derived, like topic counts or reading time.
- The design doesn't specify content: every name, date, text and count on the canvas is an example. Match structure and styling, never the words. A design change never edits `src/content/`.
- Never edit the link previews' saved data (`src/assets/link-previews/`) by hand; commit what a build changes in it.
- Don't invent facts, numbers or links. Leave a clear TODO where something is missing.

## Process

- Committing, pushing and deploying always need an explicit ask. Pushing to `main` deploys to production.
- Before committing, run the `reviewer` agent on the changes, unless the commit only changes documents. Fix every "must fix" finding, or explain why not.
- Changes reach `main` through a pull request.
- Conventional commits, one logical change per commit.
- New dependencies only when the task needs them. Always install the latest version.
- No secrets in the repo, and no third-party scripts without a clear reason.
- Vercel only hosts what GitHub Actions builds: its own builds can't run Chrome, so its Git deploys stay off.
