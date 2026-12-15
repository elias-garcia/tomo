import { writeAccentFile } from "../src/lib/accent-file.ts";
import { accentPath } from "../src/lib/tokens.ts";
import { site } from "../src/site.config.ts";

// Writes accent.css without starting Astro, which does the same on every
// start (src/lib/accent-file.ts).

await writeAccentFile();
console.log(`Wrote the ${site.accent} accent into ${accentPath}.`);
