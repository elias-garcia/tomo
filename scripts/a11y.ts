import { AxeBuilder } from "@axe-core/playwright";
import { preview } from "astro";
import { readdir, readFile } from "node:fs/promises";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { chromium, type Page } from "playwright";
import { routes } from "../packages/astro-tomo/src/lib/routes.ts";

// The starter's build, which the root's `npm run build` writes to dist/.
const dist = new URL("../dist/", import.meta.url);

// The result shows for less time than a check takes, so every pending timer
// is cancelled to keep it up.
async function copyPage(
  page: Page,
  outcome: "copied" | "failed",
): Promise<void> {
  await page.evaluate((succeeds) => {
    navigator.clipboard.write = () =>
      succeeds
        ? Promise.resolve()
        : Promise.reject(new Error("Refused, for the check."));
  }, outcome === "copied");
  await page.locator("[data-copy-button]").first().click();
  await page.locator(`[data-copy-state="${outcome}"]`).first().waitFor();
  await page.evaluate(() => {
    const last = window.setTimeout(() => undefined, 0);
    for (let id = last; id > 0; id -= 1) {
      window.clearTimeout(id);
    }
  });
  // Under load the label may have gone back before its timer was cancelled.
  await page.locator(`[data-copy-state="${outcome}"]`).first().waitFor();
}

// An interactive state, reached from the one before it. One that `requires`
// an element is skipped on a page without it (a post with no footnotes).
type State = {
  name: string;
  open: (page: Page) => Promise<void>;
  requires?: string;
};

const pages = await listPages();
// Writing is built only with a published post.
const hasWriting = pages.includes(routes.writing);
// Search is built only when the site turns it on, and then every page has its
// dialog: the build says whether it's on, so a missing button fails its states.
const hasSearch = /<dialog\b[^>]*\sdata-search[\s>]/.test(
  await readFile(new URL("index.html", dist), "utf8"),
);

// Search's results, which need posts to find (and topics to suggest).
const searchResultStates: readonly State[] = [
  {
    name: "search with results",
    open: async (page) => {
      await page.fill("[data-search-input]", "a");
      await page.locator('[data-results="posts"]:not([hidden])').waitFor();
    },
  },
  {
    name: "search with no results",
    open: async (page) => {
      // Letters that make no word, so no post matches them.
      await page.fill("[data-search-input]", "qxzjvq");
      await page.locator('[data-results="topics"]:not([hidden])').waitFor();
    },
  },
];

const searchStates: readonly State[] = [
  {
    name: "search open",
    open: (page) => page.click("[data-search-open]"),
  },
  ...(hasWriting ? searchResultStates : []),
  {
    name: "search, Download CV formats",
    open: async (page) => {
      await page.fill("[data-search-input]", "");
      await page.click('[data-action="cv"]');
    },
  },
  {
    name: "search, Download CV with no matching format",
    open: (page) => page.fill("[data-search-input]", "x"),
  },
];

const postStates: readonly State[] = [
  {
    name: "first footnote marker focused",
    open: (page) => page.locator("a.footnote-marker").first().focus(),
    requires: "a.footnote-marker",
  },
  {
    name: "heading anchor focused",
    open: (page) => page.locator(".anchor").first().focus(),
    requires: ".anchor",
  },
  {
    name: "page copied",
    open: (page) => copyPage(page, "copied"),
  },
  {
    name: "copy failed",
    open: (page) => copyPage(page, "failed"),
  },
];
const firstPost = pages.find(
  (path) =>
    path.startsWith(`${routes.writing}/`) &&
    !path.startsWith(routes.topic("")) &&
    !path.slice(routes.writing.length + 1).includes("/"),
);

// Only the states listed here are checked: a new interactive state (an open
// menu, an open dialog) is invisible to axe until it's added to its page.
const statesByPage: Record<string, readonly State[]> = {
  ...(firstPost === undefined ? {} : { [firstPost]: postStates }),
  "/": [
    {
      name: "Download CV menu open",
      open: (page) => page.click('button[popovertarget="cv-formats"]'),
    },
    {
      name: "Download CV menu, first format focused",
      // Tab from the open menu's button, so the link gets :focus-visible.
      open: async (page) => {
        await page.keyboard.press("Tab");
        const focused = await page
          .locator("#cv-formats a")
          .first()
          .evaluate((link) => link.matches(":focus-visible"));
        if (!focused) {
          throw new Error("The first CV format did not get keyboard focus.");
        }
      },
    },
    {
      name: "a work entry open",
      open: (page) => page.locator("details.entry > summary").first().click(),
      requires: "details.entry > summary",
    },
    {
      name: "image viewer open",
      requires: "[data-viewer-entry] li + li",
      // The entry with several photos, so the arrows and the count show.
      open: (page) =>
        page
          .locator("[data-viewer-entry]")
          .filter({ has: page.locator("li + li") })
          .locator("[data-viewer-open]")
          .first()
          .click(),
    },
    {
      name: "image viewer, next photo",
      requires: "[data-viewer-entry] li + li",
      open: (page) => page.keyboard.press("ArrowRight"),
    },
    {
      name: "image viewer closed",
      open: (page) => page.keyboard.press("Escape"),
    },
    ...(hasSearch ? searchStates : []),
  ],
};

const widths = [1280, 390, 320] as const;
const colorSchemes = ["light", "dark"] as const;
const tags = [
  "wcag2a",
  "wcag2aa",
  "wcag21a",
  "wcag21aa",
  "wcag22aa",
  "best-practice",
];

async function listPages(): Promise<string[]> {
  const files = await readdir(dist, {
    recursive: true,
  });
  return files
    .filter((file) => file.endsWith(".html"))
    .map(
      (file) => `/${file.replace(/\.html$/, "").replace(/(^|\/)index$/, "")}`,
    )
    .sort();
}

async function check(page: Page, where: string): Promise<void> {
  // Contrast is only meaningful once animations finish. Wait only for
  // running, finite, time-based ones: looping, scroll-driven and paused ones
  // may never finish, and a cancelled one rejects.
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter(
          (animation) =>
            animation.timeline instanceof DocumentTimeline &&
            animation.playState === "running" &&
            animation.effect?.getComputedTiming().endTime !== Infinity,
        )
        .map((animation) => animation.finished),
    ),
  );

  const overflows = await page.evaluate(
    () =>
      document.documentElement.scrollWidth >
      document.documentElement.clientWidth,
  );
  if (overflows) {
    failures.push(`${where}: the page scrolls horizontally`);
  }

  const { violations } = await new AxeBuilder({ page })
    .withTags(tags)
    .analyze();
  for (const violation of violations) {
    const targets = violation.nodes
      .map((node) => node.target.join(" "))
      .join(", ");
    failures.push(
      `${where}: ${violation.id} (${violation.help}) on ${targets}`,
    );
  }
}

// A step that throws (a timeout, say) stops the run, so name the page and
// the step it stopped at.
async function inStep<Result>(
  where: string,
  step: string,
  run: () => Promise<Result>,
): Promise<Result> {
  try {
    return await run();
  } catch (error) {
    throw new Error(`Stopped at ${where}, ${step}.`, { cause: error });
  }
}

const failures: string[] = [];
// States a page couldn't reach, said once at the end so it's never silent.
const skipped = new Set<string>();
const server = await preview({
  root: fileURLToPath(new URL("../starter/", import.meta.url)),
  outDir: fileURLToPath(dist),
  logLevel: "warn",
});
const origin = `http://localhost:${String(server.port)}`;
// The full Chromium in new headless mode, the one Lighthouse runs, instead of
// the headless shell Playwright defaults to.
const browser = await chromium.launch({ channel: "chromium" });

async function checkVariant(
  path: string,
  width: number,
  colorScheme: (typeof colorSchemes)[number],
): Promise<void> {
  const where = `${path} at ${String(width)}px, ${colorScheme}`;
  const context = await inStep(where, "opening the page", () =>
    browser.newContext({ viewport: { width, height: 800 }, colorScheme }),
  );
  const page = await inStep(where, "opening the page", () => context.newPage());
  const response = await inStep(where, "loading the page", () =>
    page.goto(`${origin}${path}`, { waitUntil: "load" }),
  );
  // The preview server serves every built page with 200, including /404.
  if (response?.status() !== 200) {
    failures.push(
      `${where}: responded ${String(response?.status())}, expected 200`,
    );
  }

  await inStep(where, "initial state", () => check(page, where));
  for (const state of statesByPage[path] ?? []) {
    if (
      state.requires !== undefined &&
      (await page.locator(state.requires).count()) === 0
    ) {
      skipped.add(
        `${path}: skipped "${state.name}", it has no ${state.requires}`,
      );
      continue;
    }
    await inStep(where, state.name, async () => {
      await state.open(page);
      // Hover effects (like dimmed rows) are not part of the state.
      await page.mouse.move(0, 0);
      await check(page, `${where}, ${state.name}`);
    });
  }

  await inStep(where, "closing the page", () => context.close());
}

try {
  // A page that was renamed or is no longer built would take its states
  // with it, without a word.
  for (const path of Object.keys(statesByPage)) {
    if (!pages.includes(path)) {
      failures.push(
        `${path}: has states to check but isn't a built page; move or remove them`,
      );
    }
  }
  const variants = pages.flatMap((path) =>
    widths.flatMap((width) =>
      colorSchemes.map(
        (colorScheme) => () => checkVariant(path, width, colorScheme),
      ),
    ),
  );
  // Each variant has its own browser context, so variants can run in
  // parallel.
  let next = 0;
  const work = async () => {
    while (next < variants.length) {
      const variant = variants[next];
      next += 1;
      await variant?.();
    }
  };
  await Promise.all(Array.from({ length: availableParallelism() }, work));
} finally {
  // Settled, not awaited one by one: an error in cleanup must not replace the
  // error that stopped the run.
  for (const result of await Promise.allSettled([
    browser.close(),
    server.stop(),
  ])) {
    if (result.status === "rejected") {
      console.error("Cleanup failed:", result.reason);
    }
  }
  for (const notice of skipped) {
    console.log(notice);
  }
  // Printed here so the issues found before a step stopped the run aren't lost.
  if (failures.length > 0) {
    // Sorted: variants finish in no fixed order.
    console.error(failures.sort().join("\n"));
    process.exitCode = 1;
  }
}

if (failures.length === 0) {
  console.log("No accessibility issues found.");
}
