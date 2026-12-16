import type { APIRoute } from "astro";
import { renderFaviconIco } from "../lib/app-icons.ts";

export const GET: APIRoute = async () =>
  new Response(await renderFaviconIco(), {
    headers: { "Content-Type": "image/x-icon" },
  });
