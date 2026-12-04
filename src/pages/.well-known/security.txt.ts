import type { APIRoute } from "astro";
import { getProfile, requireEmail } from "../../lib/content.ts";
import { requireSite } from "../../lib/navigation.ts";
import { routes } from "../../lib/routes.ts";

// How to report a security problem (RFC 9116). The file must say when it
// stops being valid, less than a year ahead: 364 days from the build, so
// every deploy renews it, and a site left unbuilt that long lets it lapse,
// which is harmless.
export const GET: APIRoute = async ({ site }) => {
  const profile = await getProfile();
  const email = requireEmail(profile, "security.txt");
  const expires = new Date();
  expires.setUTCDate(expires.getUTCDate() + 364);
  const canonical = new URL(
    routes.securityTxt,
    requireSite(site, "security.txt's address"),
  );
  const fields = [
    `Contact: ${email.href}`,
    `Expires: ${expires.toISOString()}`,
    `Canonical: ${canonical.href}`,
  ];
  return new Response(`${fields.join("\n")}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
