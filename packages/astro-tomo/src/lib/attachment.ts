// An entry's photos and its link card's image fill a slot of a row of three
// in the text column, 163px in the full column. On rows too narrow for the
// date column, windows under 468px (the row's 436px wrap plus the page's 16px
// phone sides), they fill the text column: up to 435px wide, which 880 covers
// at 2×. Up to 40rem an open job's body spans the row, so a slot is a third
// of it, less two 8px gaps.
export const photoImage = {
  widths: [110, 165, 220, 330, 480, 720, 880],
  sizes:
    "(width < 468px) calc(100vw - 2rem), (width < 40rem) calc((100vw - 3rem) / 3), 163px",
} as const;

// A photo in the image viewer: the full width of a phone, or the card, whose
// width (ImageViewer.astro) is 560px, then 70% of the window up to 840px,
// then 60% up to 1200px; the widths cover the largest at 2×. Widths past the
// original's are left out, and the original's own width added.
export const viewerImage = {
  widths: [840, 1200, 1680, 2400],
  sizes:
    "(width < 40rem) 100vw, (width < 800px) 560px, (width < 1200px) 70vw, (width < 1400px) 840px, (width < 2000px) 60vw, 1200px",
} as const;
