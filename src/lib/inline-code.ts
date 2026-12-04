// Code that must run or apply before the first render, so it's inline in
// <head>. The scripts go in through astro.config.ts as head-inline scripts,
// which Astro places after the policy's <meta> and hashes into it. The style
// is inline in the layout: Astro has no such stage for styles, so it comes
// before the <meta> and the policy doesn't cover it.

// The page transition's opt-in, ahead of the stylesheets: Chrome looks for it
// on the new page before a linked stylesheet applies, and skips the
// transition when it isn't there yet.
export const viewTransitionStyle = `@media (prefers-reduced-motion: no-preference) {
  @view-transition {
    navigation: auto;
  }
}`;

// The search shortcut is ⌘K on Apple's systems and Ctrl K elsewhere; set
// before the first render so the header button doesn't change. No API says
// which modifier a keyboard has, so the system is read from the user agent:
// every browser keeps it there.
export const searchShortcutScript = `if (!/Mac|iPhone|iPad|iPod/.test(navigator.userAgent)) {
  document.documentElement.dataset.shortcut = "other";
}`;

// Arriving at the site (from another site, typed, or reloaded), the page's
// blocks settle in one after another; coming from one of its pages, it
// arrives as one piece. Set before the first render, so nothing shows before
// its turn. Back and forward keep the referrer of the entry's first load, not
// the page just left: the history says where the visitor came from. Without
// the Navigation API, they arrive as one piece.
export const arrivalScript = `{
  const activation = window.navigation?.activation;
  const [timing] = performance.getEntriesByType("navigation");
  const type =
    activation?.navigationType ??
    (timing instanceof PerformanceNavigationTiming ? timing.type : undefined);
  const arriving =
    type === "reload"
      ? true
      : type === "traverse"
        ? activation.from === null
        : type === "back_forward"
          ? false
          : document.referrer === "" ||
            new URL(document.referrer).origin !== location.origin;
  if (arriving) {
    document.documentElement.dataset.arrive = "";
  }
}`;

// Moving between Writing pages only changes the list, so the entrance doesn't
// replay; an arrival (data-arrive, set first by the arrival script) plays
// instead. It runs on every page: this one must be a list page (the layout's
// writingList), and so must the one left, whose address the pattern matches
// (writing/[...index].astro, writing/topics/[topic].astro).
export const writingInPlaceScript = `{
  const activation = window.navigation?.activation;
  const from = activation?.from?.url;
  if (
    typeof from === "string" &&
    activation.navigationType !== "reload" &&
    !("arrive" in document.documentElement.dataset) &&
    "writingList" in document.documentElement.dataset &&
    /^\\/writing(\\/topics\\/[^/]+)?$/.test(new URL(from).pathname)
  ) {
    document.documentElement.dataset.inPlace = "";
  }
}`;
