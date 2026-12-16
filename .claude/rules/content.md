---
paths:
  - "starter/src/content/**"
  - "packages/astro-tomo/src/collections.ts"
  - "packages/astro-tomo/src/interface/**"
  - "packages/astro-tomo/src/components/**"
  - "packages/astro-tomo/src/lib/**"
  - "packages/astro-tomo/src/pages/**"
  - "packages/astro-tomo/src/layouts/**"
---

# Content

- **Content is never restricted; the layout copes.** Never add a length limit to a field. A post's `description`, the profile's `description` and a job's `place` are required; every other descriptive field is optional, and the layout closes up without it.
- **Build only what has content.** There are no empty states: a section with no entries isn't built, its heading included.
- **Writing exists while there is a published post** (drafts count only in the dev server). Without it, nothing that points to it is built: its Home section, its nav item, its index, topic and post pages, its search group and suggestions, and the Subscribe link.
- **The interface's text lives in the package,** in `src/interface/`, one file per part of the site. A site's file of the same name in its `src/content/interface/` replaces only the keys it sets. The starter has none: a change to the interface's text is the theme's, in the package.
- **Copy is stored as whole phrases with placeholders, never as fragments.** Symbols, typographic marks and code keywords aren't copy.
- **Voice:** plain English, sentence case, short sentences. Titles are in English; a source in another language is translated and its language noted.
- **Dates:** day and short month in lists, short month and year on Home, the full date in a post's header and the short one on phones. Entries are a month and year where the month is known; work and other periods are years only.
- **Ranges** use a spaced en dash, never a hyphen.
- **The separator** between facts is "·", as its own element.
- **Straight quotes and apostrophes** in visible text, as typed. Markdown doesn't curl them.
- **No mention of read.cv** anywhere on the site.
- **An entry's description** holds paragraphs, bulleted lists, bold, italic and links, nothing else.
- **An entry's attachment** is up to three images or one link card, never both. A link card needs only its address: its title, image and site name are read from that page, and the entry may override any of them.
- **One file per photo,** at its original size. Never crop, re-colour or keep a second copy: the thumbnail and the viewer are made from the same file.
- **`cv: false`** keeps an entry on the site and off the CV.
