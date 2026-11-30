import type { APIRoute } from "astro";
import { getProfile } from "../lib/content.ts";

// The web app manifest: the name an installed shortcut shows comes from the
// profile, like every other place the name appears.
export const GET: APIRoute = async () => {
  const { name } = await getProfile();
  const manifest = {
    name,
    short_name: name,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    theme_color: "#FFFFFF",
    background_color: "#FFFFFF",
    display: "browser",
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { "Content-Type": "application/manifest+json" },
  });
};
