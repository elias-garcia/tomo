---
paths:
  - "src/**/*.astro"
  - "src/styles/**"
---

# Styles and components

How the code expresses the design. What the design is: `DESIGN.md`.

- **Tokens only.** No raw colours, sizes, radii, durations or z-indexes in a component's rules. Shared values come from `tokens.css`.
- **A value only one component uses** is a custom property at the top of that component's root rule, used through `var()`. It moves to `tokens.css` when a second component needs it. Every colour, every member of a scale (type, spacing, layers) and any value read outside the component (a `::view-transition-*` rule, a script) is in `tokens.css` even with one user.
- **Type:** font-size tokens only, in `rem`. Elements that hold text get a minimum size, not a fixed height.
- **Spacing:** gaps live on the parent (`gap`), so headings and blocks carry no outer margins. The exceptions are prose, and a single child that sits at a different distance from siblings that otherwise touch. Page-level gaps only through `--space-page`, `--space-section` and `--space-footer`.
- **Motion:** `--dur-move` and `--dur-quick` with `--ease-settle` and `--ease`, never raw values. Menus use a transition and `@starting-style`, never keyframes. Gestures set transforms on the moving element, never through a variable on a parent.
- **A new block joins the arrival cascade** (`class="enter"` and `--i`), and a new page passes its last step to the base layout.
- **Hover** styles sit in `@media (hover: hover) and (pointer: fine)`. Press states use `:active` alone, with no touch listener added for them.
- **Heights:** `100svh` for the page shell and `dvh` for open dialogs, never `100vh`.
- **Scoping.** Astro scopes a nested selector that starts with `&` followed by anything but a space, or ends in `&`. A bare `.x` or `& .x` inside a rule stays unscoped and reaches into every component inside. Write a child combinator for the component's own elements, and `:global()` for content from elsewhere (MDX, slots).
- **Global CSS** only for tokens, reset and base element styles.
- **Icons** are drawn only by `Icon.astro`, by Tabler name. Never inline an `<svg>`, draw an icon by hand or put a `<title>` inside one. A new icon is an import there and a row in the spec's table.
- **Links:** `TextLink` inside a sentence, the base `a` style for a title that leads somewhere, `QuietLink` for navigation. Only the header nav and a post's topic draw the quiet style in place; nothing else restyles a link.
- **Links to other sites** open in a new tab through `linkTarget()`.
- **Both themes, and forced colours** for colour changes: a state never relies on a fill alone. System colour keywords are allowed only inside `@media (forced-colors: active)`.
