---
paths:
  - "packages/astro-tomo/src/**/*.astro"
  - "packages/astro-tomo/src/styles/**"
---

# Accessibility and semantic HTML

- **WCAG 2.2 AA in both themes.** Every page passes `npm run check:a11y` in light and dark, at desktop and phone widths down to 320px, with no sideways scroll.
- **Landmarks:** one `<header>`, one named `<nav>`, `<main id="content">` and `<footer>`, and nothing else. A `<section>` never carries a name: people move through sections by their headings, and named regions bury the four landmarks that matter. The scrollable code blocks and tables are focusable, so they need a role and a name: `group`, not `region`, because a post can repeat them and a landmark per block would bury the four.
- **Headings:** one `h1` per page, no skipped levels.
- **Elements:** lists are `<ul role="list">` (the role keeps list semantics in Safari); dates are `<time datetime>` with the full value; contact is `<address>` with a `<dl>`; a page intro is a `<header>` inside `main`.
- **Controls are real elements:** `<a>`, `<button>` or `<summary>`. A row with nowhere to go is not an `<a>` and not focusable. Links can't nest: where a row holds other links, the title is the link.
- **What you see, read and tab through is one order.** No CSS `order`, no `row-reverse`, no positive `tabindex`, and no `display: contents` on a landmark or list (some browsers drop its semantics).
- **Focus:** the site-wide ring, following the element's shape; never removed from a control. A dialog returns focus to what opened it, with the ring only when it was closed from the keyboard.
- **Names:** an icon is `aria-hidden` beside its label, and a control with only an icon has an accessible name. A decorative image has `alt=""`. A control's accessible name doesn't change while its visible label stays the same.
- **Punctuation that is drawn** (a separator dot, a line break between two facts) gets a visually hidden comma, so the sentence still reads aloud.
- **Status changes** (a result count, "Copied") go through one polite live region, announced once typing stops, never on every key.
- **Every gesture has a control** that does the same (WCAG 2.5.1, 2.5.7), and every target meets 2.5.8 by size.
- **Zoom always works:** never `user-scalable=no` or `maximum-scale`.
- **Forced colours:** accent marks map to the system's link colour; controls get a border; selected and highlighted things get the system's highlight colour as a border or outline; text colours are left to the browser.
- **Reduced motion is gentler, not zero:** things fade instead of moving, and loops stop.
- **Weights:** `b` and `strong` are 600 and `th` is 500; nothing falls back to the browser's bold.
- **Language:** `lang` on the document, and on any phrase in another language.
- **No DPUB roles:** `doc-endnotes` would add a landmark to every post.
