import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";
import {
  astroBin,
  checkPdf,
  isInPrintsFolder,
  isLeftoverPrint,
  isRunning,
} from "./cv-pdf.ts";

// A PDF with one page per text, in a standard font, and any extra objects.
function pdfWith(pages: string[], extraObjects: string[] = []): Buffer {
  // Each page is an object and its contents the next, after the first three.
  const pageNumbers = pages.map((_, index) => 4 + index * 2);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageNumbers.map((number) => `${String(number)} 0 R`).join(" ")}] /Count ${String(pages.length)} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ...pages.flatMap((text, index) => {
      const stream = `BT /F1 12 Tf 72 720 Td (${text}) Tj ET`;
      return [
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${String(5 + index * 2)} 0 R >>`,
        `<< /Length ${String(stream.length)} >>\nstream\n${stream}\nendstream`,
      ];
    }),
    ...extraObjects,
  ];
  let body = "%PDF-1.7\n";
  const offsets = objects.map((object, index) => {
    const offset = body.length;
    body += `${String(index + 1)} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = body.length;
  body += `xref\n0 ${String(objects.length + 1)}\n0000000000 65535 f \n`;
  body += offsets
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join("");
  body += `trailer\n<< /Size ${String(objects.length + 1)} /Root 1 0 R >>\nstartxref\n${String(xref)}\n%%EOF\n`;
  return Buffer.from(body, "latin1");
}

test("checkPdf passes a PDF that reads as the page, whitespace aside", async () => {
  assert.deepEqual(
    await checkPdf(
      pdfWith(["Ada Lovelace", "Engineer"]),
      "Ada  Lovelace\nEngineer",
    ),
    { pages: 2, problems: [] },
  );
});

test("checkPdf reports where the PDF's text first differs", async () => {
  const { problems } = await checkPdf(pdfWith(["Born 1815"]), "Born 1816");
  assert.deepEqual(problems, [
    `The CV's text reads "5" where the page has "6".`,
  ]);
});

test("checkPdf reports a CV longer than two pages", async () => {
  const { pages, problems } = await checkPdf(
    pdfWith(["One", "Two", "Three"]),
    "One Two Three",
  );
  assert.equal(pages, 3);
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? "", /is 3 pages long; it must fit 2/);
});

test("checkPdf reports a font embedded as Type 3", async () => {
  const { problems } = await checkPdf(
    pdfWith(["Ada"], ["<< /Type /Font /Subtype /Type3 >>"]),
    "Ada",
  );
  assert.equal(problems.length, 1);
  assert.match(problems[0] ?? "", /embedded as Type 3/);
});

async function endedProcessId(): Promise<number> {
  const child = spawn(process.execPath, ["--eval", ""]);
  await once(child, "exit");
  assert.ok(child.pid !== undefined);
  return child.pid;
}

test("isRunning tells a running process from an ended one", async () => {
  assert.equal(isRunning(process.pid), true);
  assert.equal(isRunning(await endedProcessId()), false);
});

test("isLeftoverPrint keeps this process's folder and removes an ended one's", async () => {
  assert.equal(isLeftoverPrint(String(process.pid)), false);
  assert.equal(isLeftoverPrint(String(await endedProcessId())), true);
});

test("astroBin reads the astro command from astro's package.json", () => {
  assert.equal(
    astroBin({ name: "astro", bin: { astro: "bin/astro.mjs" } }),
    "bin/astro.mjs",
  );
  for (const manifest of [null, {}, { bin: "bin/astro.mjs" }, { bin: {} }]) {
    assert.throws(() => astroBin(manifest), /names no astro command/);
  }
});

test("isInPrintsFolder matches the prints folder and what is in it", () => {
  const root = new URL("file:///home/site/");
  assert.equal(
    isInPrintsFolder(root, "/home/site/.astro/cv-print", false),
    true,
  );
  assert.equal(
    isInPrintsFolder(root, "/home/site/.astro/cv-print/123/cv.pdf", false),
    true,
  );
});

test("isInPrintsFolder matches Windows paths with either separator", () => {
  const root = new URL("file:///C:/site/");
  assert.equal(
    isInPrintsFolder(root, "C:\\site\\.astro\\cv-print\\123\\cv.pdf", true),
    true,
  );
  assert.equal(
    isInPrintsFolder(root, "C:/site/.astro/cv-print/123/cv.pdf", true),
    true,
  );
  assert.equal(isInPrintsFolder(root, "C:/site/.astro/cv-print", true), true);
});

test("isInPrintsFolder leaves out the site's other files", () => {
  const root = new URL("file:///home/site/");
  assert.equal(
    isInPrintsFolder(root, "/home/site/.astro/cv-print-other/cv.pdf", false),
    false,
  );
  assert.equal(
    isInPrintsFolder(root, "/home/site/src/content/profile.yaml", false),
    false,
  );
});
