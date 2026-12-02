import type { APIRoute } from "astro";
import { getProfile } from "../../lib/content.ts";
import { renderSiteImage } from "../../lib/share-image.ts";

// The share image for every page but posts.
export const GET: APIRoute = async () => {
  const profile = await getProfile();
  const png = await renderSiteImage({ name: profile.name, role: profile.role });
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png" },
  });
};
