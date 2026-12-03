import { readFile } from "node:fs/promises";
import type { APIRoute } from "astro";
import sharp from "sharp";

// The photo at an address that doesn't change between builds, for the
// structured data: the page's own copy has a build-hashed name. The path is
// relative to the project root, where Astro runs.
export const GET: APIRoute = async () => {
  const photo = await sharp(await readFile("src/assets/avatar.jpg"))
    .resize(400, 400)
    .jpeg()
    .toBuffer();
  return new Response(new Uint8Array(photo), {
    headers: { "Content-Type": "image/jpeg" },
  });
};
