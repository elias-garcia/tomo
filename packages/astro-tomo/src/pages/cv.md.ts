import type { APIRoute } from "astro";
import { renderCvMarkdown } from "../lib/cv.ts";
import { requireSite } from "../lib/navigation.ts";

export const GET: APIRoute = async ({ site }) =>
  new Response(await renderCvMarkdown(requireSite(site, "the CV's links")), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
