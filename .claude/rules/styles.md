---
paths:
  - "packages/astro-tomo/src/**/*.astro"
  - "packages/astro-tomo/src/styles/**"
---

# Styles and components

How the code expresses the design. What the design is: the canvas (`CLAUDE.md`, Sources of truth).

- **Tokens only.** No raw colours, sizes, radii, durations or z-indexes in a component's rules. Shared values come from `tokens.css`, the accent's from the accent's stylesheet, which the integration makes from the `accent` option (`src/lib/accent-stylesheet.ts`).
- **A value only one component uses** is a custom property at the top of that component's root rule, used through `var()`, with the value the canvas gives. It moves to `tokens.css` when a second component needs it. Every colour, every member of a scale (type, spacing, layers) and any value read outside the component (a `::view-transition-*` rule, a script) is in `tokens.css` even with one user, except the accent's five, which the accent's stylesheet holds and nobody writes by hand.
- **Type:** font-size tokens only, in `rem`. Never a font size on `html` or `:root`: text follows the reader's system text size. Elements that hold text get a minimum size, not a fixed height.
- **Wrapping** is set once on the site root (`text-wrap: pretty`, `overflow-wrap: break-word`); standalone headings add `balance`. No `hyphens`, except in search rows at the largest text sizes. A grid or flex column that holds text must be able to shrink, or a long word widens the page.
- **Spacing:** gaps live on the parent (`gap`), so headings and blocks carry no outer margins. The exceptions are prose, and a single child that sits at a different distance from siblings that otherwise touch. Page-level gaps only through `--space-page`, `--space-section` and `--space-footer`.
- **One breakpoint,** `40rem`, and no other width query for layout. Entry attachments are the only container query. Layouts for very large text switch on `em`, which follows the reader's text size. Grids have explicit column counts, never `auto-fit`.
- **Motion:** `--dur-move` and `--dur-quick` with `--ease-settle` and `--ease`, never raw values. The one exception is a zoomed photo settling after a gesture: `--dur-zoom-settle` with `--ease-zoom-settle`. Animate transform and opacity; only expanding rows and `<details>` animate a height. Menus use a transition and `@starting-style`, never keyframes. Gestures set transforms on the moving element, never through a variable on a parent.
- **A new block joins the arrival cascade** (`class="enter"` and `--i`), and a new page passes its last step to the base layout.
- **Hover** styles sit in `@media (hover: hover) and (pointer: fine)`. Touch press states sit in `@media (hover: none), (pointer: coarse)` and use `:active` alone, with no touch listener added for them. Never use such a block to undo a hover style: it can cancel a press.
- **Touch:** `user-select: none` only on control labels, never on `body` or on anything a visitor would copy. The page's side padding comes from `--page-start` and `--page-end`, which clear a notch.
- **Heights:** `100svh` for the page shell and `dvh` for open dialogs, never `100vh`.
- **Scrollbars:** the gutter is reserved on the page and on the search results (`scrollbar-gutter: stable`). Never compensate with padding.
- **Scoping.** Astro scopes a nested selector that starts with `&` followed by anything but a space, or ends in `&`. A bare `.x` or `& .x` inside a rule stays unscoped and reaches into every component inside. Write a child combinator for the component's own elements, and `:global()` for content from elsewhere (MDX, slots).
- **Global CSS** only for tokens, reset and base element styles.
- **Icons** are drawn only by `Icon.astro`, by Tabler name. Never inline an `<svg>`, draw an icon by hand or put a `<title>` inside one.
- **Links:** `TextLink` inside a sentence, the base `a` style for a title that leads somewhere, `QuietLink` for navigation. Only the header nav and a post's topic draw the quiet style in place; nothing else restyles a link.
- **Links to other sites** open in a new tab through `linkTarget()`.
- **Both themes, and forced colours** for colour changes: a state never relies on a fill alone. System colour keywords are allowed only inside `@media (forced-colors: active)`.
