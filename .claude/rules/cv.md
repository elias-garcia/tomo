---
paths:
  - "packages/astro-tomo/index.ts"
  - "packages/astro-tomo/src/cv/**"
  - "packages/astro-tomo/src/pages/cv.md.ts"
  - "packages/astro-tomo/src/lib/cv.ts"
  - "packages/astro-tomo/src/lib/cv-pdf.ts"
---

# The CV (`/cv.pdf` and `/cv.md`)

- **Only what's in the collections.** Nothing is written or rephrased for the CV, and it is never edited by hand. Both files come from the same data, in the same order.
- **Two pages.** The build fails at three. Trim content, never the layout.
- **A job never splits across pages,** and a heading never ends one. The exception is a job split by project, which may break between two projects but never inside one.
- **Spacing and line heights are the site's tokens scaled with the text,** declared once at the top of the print styles. No other values. Gaps live on the parent, so rows have no padding.
- **Always the light palette,** greys only, whatever the visitor's or the build machine's settings.
- **For parsers:** one column, real text in reading order, contact details in the body (never a page header or footer), no text in images.
- **Static font files, not the variable font:** Chromium embeds the variable one in a format some parsers read badly. The print fails if the PDF has a Type 3 font.
- **No tabular figures, contextual alternates or font features on the print page:** those glyphs have no character code, so a parser reads them as nothing.
- **Straight apostrophes in the CV's content:** Chromium writes a curly one into the PDF as a different character.
- **The print reads the PDF back** and fails unless its text is the page's whole text, in order.
- **In the dev server the print's checks only warn:** the two pages, the Type 3 font and the read-back fail the build, and print a warning in dev, which still serves the PDF.
- **Links:** an entry's link is its title, with no address printed; only the contact band writes addresses out. `/cv.md` writes every address after its title, since a reader of text can't click.
- **The PDF's Title is the page's `<title>`.** No Author: setting one would mean post-processing the file.
