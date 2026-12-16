import { build, preview } from "astro";
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { chromium } from "playwright";
import { cvPrintRoute } from "../src/lib/cv-print-route.ts";
import { routes } from "../src/lib/routes.ts";

// Prints the CV page to public/cv.pdf, then checks the PDF as a parser reads
// it. The site doesn't publish the page, so this builds the site with it
// first, in the `cv` mode and into a folder of its own: dist/ keeps the
// site's build.
const output = new URL("../public/cv.pdf", import.meta.url);
const maximumPages = 2;
// `npm run dev` passes --dev: there a CV that fails its checks is still
// written, with a warning, so the dev server starts and the author can fix
// it; `npm run build` prints it again, so that PDF never ships. A CV that
// can't be printed at all still stops dev, and that includes any error that
// fails the site's build, since the print builds the whole site.
const { values: options } = parseArgs({
  options: { dev: { type: "boolean", default: false } },
});

// Whitespace is left out on both sides: a parser may split or join lines.
function compact(text: string): string {
  return text.replace(/\s+/g, "");
}

// The PDF must read back as the page's whole text, in order: a parser reads
// a glyph without a character code of its own (one of the font's alternates)
// as nothing, which drops digits, dots and dashes.
async function checkPdf(pdf: Buffer, pageText: string) {
  const problems: string[] = [];
  // The static fonts embed as TrueType. A Type 3 font, which some parsers read
  // badly, means they didn't load or a character fell back to another font.
  // Chromium writes font dictionaries uncompressed, so the marker is plain text.
  if (pdf.includes("/Type3")) {
    problems.push(
      "The CV's PDF has a font embedded as Type 3: the print page's static fonts didn't load, or a character fell back to another font.",
    );
  }
  const loading = getDocument({ data: new Uint8Array(pdf) });
  try {
    const parsed = await loading.promise;
    if (parsed.numPages > maximumPages) {
      problems.push(
        `The CV is ${String(parsed.numPages)} pages long; it must fit ${String(maximumPages)}. Shorten an entry, or set \`cv: false\` on one to keep it on the site only.`,
      );
    }
    const runs: string[] = [];
    for (let number = 1; number <= parsed.numPages; number += 1) {
      const content = await (await parsed.getPage(number)).getTextContent();
      runs.push(
        ...content.items.map((item) => ("str" in item ? item.str : "")),
      );
    }
    const read = compact(runs.join(""));
    const expected = compact(pageText);
    if (read !== expected) {
      let at = 0;
      while (read[at] === expected[at]) {
        at += 1;
      }
      problems.push(
        `The CV's text reads "${read.slice(at, at + 40)}" where the page has "${expected.slice(at, at + 40)}".`,
      );
    }
    return { pages: parsed.numPages, problems };
  } finally {
    await loading.destroy();
  }
}

// Signal 0 only checks that the process exists: ESRCH says it doesn't, and
// EPERM says it does but belongs to another user.
function isRunning(processId: number): boolean {
  try {
    process.kill(processId, 0);
    return true;
  } catch (error) {
    return error instanceof Error && "code" in error && error.code === "EPERM";
  }
}

// Each thing started is released even when a later step fails, and a
// failure while releasing is logged, never put in place of the error that
// stopped the print.
const release = (what: string, done: Promise<unknown>) =>
  done.catch((error: unknown) => {
    console.error(`Couldn't ${what}:`, error);
  });

// Inside the project, next to the files Astro builds it from: Astro moves
// them into outDir with a rename, which fails across filesystems, as from
// Vercel's build directory to its /tmp. Each print has a folder of its own,
// named after its process, so two prints at once (`npm run dev` while a build
// prints) never empty each other's; a folder whose process has ended is left
// from a print that was killed before cleaning up, and goes, as does one
// named after this process, left by an ended one that had the same ID. A
// leftover that can't be removed is only logged, but this print's own folder
// must be emptied: the print never builds into one it couldn't empty.
// Process IDs only mean this within one PID namespace: prints sharing a
// checkout from a container and its host can remove each other's folder, and
// a leftover folder whose ID a running process now has stays until it ends.
const printsDir = new URL("../.astro/cv-print/", import.meta.url);
await mkdir(printsDir, { recursive: true });
for (const entry of await readdir(printsDir)) {
  const processId = Number(entry);
  if (processId !== process.pid && !isRunning(processId)) {
    await release(
      `remove the leftover print ${entry}`,
      rm(new URL(entry, printsDir), { recursive: true, force: true }),
    );
  }
}
const outDir = fileURLToPath(new URL(String(process.pid), printsDir));
await rm(outDir, { recursive: true, force: true });
await mkdir(outDir);
try {
  await build({
    mode: "cv",
    outDir,
    logLevel: "warn",
    integrations: [cvPrintRoute(() => true)],
  });
  const server = await preview({ outDir, logLevel: "warn" });
  try {
    // Chromium writes its user agent into the PDF as the Creator: given one
    // at launch, the field names the program rather than the machine. A
    // page's own user agent doesn't reach the PDF.
    // The channel picks the full Chromium in new headless mode, the one
    // Lighthouse runs, instead of the headless shell Playwright defaults to.
    const browser = await chromium.launch({
      channel: "chromium",
      args: ["--user-agent=Chromium"],
    });
    try {
      const page = await browser.newPage();
      await page.emulateMedia({ media: "print", colorScheme: "light" });
      await page.goto(
        `http://localhost:${String(server.port)}${routes.cvPrint}`,
        {
          waitUntil: "load",
        },
      );
      await page.evaluate(async () => {
        await document.fonts.ready;
      });
      const pdf = await page.pdf({
        preferCSSPageSize: true,
        printBackground: true,
        tagged: true,
        outline: true,
      });
      const { pages, problems } = await checkPdf(
        pdf,
        await page.locator("main").innerText(),
      );
      if (options.dev) {
        for (const problem of problems) {
          console.warn(`Warning: ${problem}`);
        }
      } else if (problems.length > 0) {
        throw new Error(problems.join("\n"));
      }
      // public/ holds only cv.pdf, which git doesn't keep, so a fresh clone
      // has no public/ to write into.
      await mkdir(new URL(".", output), { recursive: true });
      await writeFile(output, pdf);
      const summary = `${String(pages)} pages, ${String(pdf.length)} bytes`;
      console.log(
        problems.length > 0
          ? `Printed the CV, with the warnings above, which fail \`npm run build\`: ${summary}.`
          : `Printed the CV: ${summary}.`,
      );
    } finally {
      await release("close the browser", browser.close());
    }
  } finally {
    await release("stop the preview server", server.stop());
  }
} finally {
  await release(
    "remove the temporary build",
    rm(outDir, { recursive: true, force: true }),
  );
}
