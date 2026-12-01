import type { APIRoute } from "astro";
import { getProfile } from "../lib/content.ts";
import { routes } from "../lib/routes.ts";
import { readTokenColours } from "../lib/tokens.ts";

// The web app manifest: the name an installed shortcut shows comes from the
// profile, like every other place the name appears.
export const GET: APIRoute = async () => {
  const [{ name }, colour] = await Promise.all([
    getProfile(),
    readTokenColours(),
  ]);
  // The light page's background: a manifest has one colour for both themes.
  const background = colour("light", "bg");
  const manifest = {
    name,
    short_name: name,
    // An installed shortcut opens Home, whatever page it was added from.
    id: routes.home,
    start_url: routes.home,
    icons: [
      { src: routes.appIcon("icon-192"), sizes: "192x192", type: "image/png" },
      { src: routes.appIcon("icon-512"), sizes: "512x512", type: "image/png" },
      {
        src: routes.appIcon("icon-maskable-512"),
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    theme_color: background,
    background_color: background,
    display: "browser",
  };
  return new Response(JSON.stringify(manifest, null, 2), {
    headers: { "Content-Type": "application/manifest+json" },
  });
};
