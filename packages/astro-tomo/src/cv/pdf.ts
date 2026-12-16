import { readFile } from "node:fs/promises";
import type { APIRoute } from "astro";
import { cvPdfPath } from "virtual:astro-tomo/cv-pdf";

// The CV printed when the build or the dev server started (src/lib/cv-pdf.ts).
export const GET: APIRoute = async () => {
  if (cvPdfPath === undefined) {
    throw new Error("The CV wasn't printed for this build.");
  }
  return new Response(new Uint8Array(await readFile(cvPdfPath)), {
    headers: { "Content-Type": "application/pdf" },
  });
};
