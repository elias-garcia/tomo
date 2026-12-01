import type { APIRoute } from "astro";
import { renderFaviconSvg } from "../lib/app-icons.ts";

export const GET: APIRoute = async () =>
  new Response(await renderFaviconSvg(), {
    headers: { "Content-Type": "image/svg+xml" },
  });
