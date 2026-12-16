import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  access,
  mkdir,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { preview, type AstroIntegrationLogger } from "astro";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { chromium } from "playwright";
import { routes } from "./routes.ts";

// Prints the CV page to a PDF, then checks the PDF as a parser reads it. The
// site doesn't publish the page, so this builds the site with it first, into
// a folder of its own: the site's build keeps its own. The
// print's build is another Astro process, which the integration sees by
// `printBuildVariable`: a build inside the running dev server stops the dev
// server from updating pages on content edits.
export const printBuildVariable = "ASTRO_TOMO_CV_PRINT";
const maximumPages = 2;

// Whitespace is left out on both sides: a parser may split or join lines.
function compact(text: string): string {
  return text.replace(/\s+/g, "");
}

// The PDF must read back as the page's whole text, in order: a parser reads
// a glyph without a character code of its own (one of the font's alternates)
// as nothing, which drops digits, dots and dashes.
export async function checkPdf(pdf: Buffer, pageText: string) {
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
export function isRunning(processId: number): boolean {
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
// named after its process, so two prints at once (the dev server while a
// build prints) never remove each other's; a folder whose process has ended is
// left from a print that was killed before cleaning up, and goes. A leftover
// that can't be removed is only logged. Each print builds into a new folder
// inside its process's, and the earlier prints there, including any left by
// an ended process that had the same ID, go once the new PDF is written.
// Process IDs only mean this within one PID namespace: prints sharing a
// checkout from a container and its host can remove each other's folder, and
// a leftover folder whose ID a running process now has stays until it ends.
export function isLeftoverPrint(folderName: string): boolean {
  const processId = Number(folderName);
  return processId !== process.pid && !isRunning(processId);
}

export function printsFolder(root: URL): URL {
  return new URL(".astro/cv-print/", root);
}

// For the dev server's watcher, which hands it forward-slash paths, on
// Windows too, and names a folder without a trailing slash. A prefix, not a
// glob, so a site's path with glob characters in it still matches.
export function isInPrintsFolder(
  root: URL,
  path: string,
  windows = process.platform === "win32",
): boolean {
  const forwardSlashes = (anyPath: string) =>
    windows ? anyPath.replaceAll("\\", "/") : anyPath;
  const prints = forwardSlashes(fileURLToPath(printsFolder(root), { windows }));
  const normalized = forwardSlashes(path);
  return normalized === prints.slice(0, -1) || normalized.startsWith(prints);
}

function printFolder(root: URL): URL {
  return new URL(`${String(process.pid)}/`, printsFolder(root));
}

// The PDF stays in this process's folder while the build or the dev server
// serves it, and goes with the folder when they end. A dev server that's
// killed leaves it, for the next print to remove. Each print writes into a
// new folder inside it: a dev server that restarts prints again in the same
// process, and keeps serving the previous PDF while the new one prints, and
// for good if the new print fails.
export async function removePrint(root: URL): Promise<void> {
  await rm(printFolder(root), { recursive: true, force: true });
}

// The path of the astro command, relative to astro's package.json.
export function astroBin(manifest: unknown): string {
  if (
    typeof manifest !== "object" ||
    manifest === null ||
    !("bin" in manifest) ||
    typeof manifest.bin !== "object" ||
    manifest.bin === null ||
    !("astro" in manifest.bin) ||
    typeof manifest.bin.astro !== "string"
  ) {
    throw new Error("astro's package.json names no astro command in bin.");
  }
  return manifest.bin.astro;
}

// The site's own Astro, run as its CLI is.
async function astroCommand(root: URL): Promise<string> {
  const require = createRequire(new URL("package.json", root));
  const manifestPath = require.resolve("astro/package.json");
  const manifest: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
  return fileURLToPath(
    new URL(astroBin(manifest), pathToFileURL(manifestPath)),
  );
}

async function buildWithPrintPage(root: URL, outDir: string): Promise<void> {
  const command = await astroCommand(root);
  const code = await new Promise<number | null>((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        command,
        "build",
        "--silent",
        "--root",
        fileURLToPath(root),
        "--outDir",
        outDir,
      ],
      {
        // The dev server sets NODE_ENV to development, which would make this
        // a development build. The site's build prints its own log and the
        // same warnings; errors still show with --silent.
        env: {
          ...process.env,
          NODE_ENV: "production",
          [printBuildVariable]: "true",
        },
        stdio: "inherit",
      },
    );
    child.on("error", reject);
    child.on("exit", resolve);
  });
  if (code !== 0) {
    throw new Error("The site's build with the CV's print page failed.");
  }
}

// Chromium comes with `@playwright/browser-chromium`'s install script, which
// npm skips unless the site approves it. Approved by name, with `true`, it
// stays approved across the package's versions. npm install doesn't run the
// script of a package already in node_modules once it's approved, but npm
// rebuild does, and it also runs again an approved script whose download
// failed or whose browser was removed.
const chromiumMissingMessage = [
  "The CV can't be printed: Chromium isn't installed.",
  "npm skips the install scripts a site hasn't approved, and @playwright/browser-chromium's is the one that downloads Chromium.",
  "Approve it, at any version, in your site's package.json:",
  "",
  '  "allowScripts": {',
  '    "@playwright/browser-chromium": true',
  "  }",
  "",
  "Then run the script with npm rebuild @playwright/browser-chromium: npm install doesn't run it for a package that's already installed.",
  "",
  "If it's already approved, run the same command to run the script again.",
].join("\n");

async function isInstalled(executable: string): Promise<boolean> {
  try {
    await access(executable);
    return true;
  } catch {
    return false;
  }
}

// `strict` is off in the dev server: there a CV that fails its checks is
// still printed, with a warning, so the dev server starts and the author can
// fix it; the build prints it again, so that PDF never ships. A CV that can't
// be printed at all still stops the dev server, and that includes any error
// that fails the site's build, since the print builds the whole site.
export async function printCv({
  root,
  strict,
  logger,
}: {
  root: URL;
  strict: boolean;
  logger: AstroIntegrationLogger;
}): Promise<string> {
  // Checked first, so a missing Chromium stops the print before it builds
  // the site.
  if (!(await isInstalled(chromium.executablePath()))) {
    throw new Error(chromiumMissingMessage);
  }
  const prints = printsFolder(root);
  await mkdir(prints, { recursive: true });
  for (const entry of await readdir(prints)) {
    if (isLeftoverPrint(entry)) {
      await release(
        `remove the leftover print ${entry}`,
        rm(new URL(`${entry}/`, prints), { recursive: true, force: true }),
      );
    }
  }
  const folder = printFolder(root);
  const printName = randomUUID();
  const print = new URL(`${printName}/`, folder);
  const output = fileURLToPath(new URL("cv.pdf", print));
  const outDir = fileURLToPath(new URL("site/", print));
  await mkdir(outDir, { recursive: true });
  try {
    await buildWithPrintPage(root, outDir);
    const server = await preview({
      root: fileURLToPath(root),
      outDir,
      logLevel: "warn",
    });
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
          { waitUntil: "load" },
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
        if (strict && problems.length > 0) {
          throw new Error(problems.join("\n"));
        }
        for (const problem of problems) {
          logger.warn(problem);
        }
        await writeFile(output, pdf);
        // Only once this print is written do the earlier ones go, including
        // any left in this folder by an ended process that had the same ID.
        for (const entry of await readdir(folder)) {
          if (entry !== printName) {
            await release(
              `remove the earlier print ${entry}`,
              rm(new URL(`${entry}/`, folder), {
                recursive: true,
                force: true,
              }),
            );
          }
        }
        const summary = `${String(pages)} pages, ${String(pdf.length)} bytes`;
        logger.info(
          problems.length > 0
            ? `Printed the CV, with the warnings above, which fail the build: ${summary}.`
            : `Printed the CV: ${summary}.`,
        );
        return output;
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
}
