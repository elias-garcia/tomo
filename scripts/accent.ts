import { accentFileMessage, writeAccentFile } from "../src/lib/accent-file.ts";

// Writes accent.css without starting Astro, which does the same on every
// build and dev start (src/lib/accent-file.ts).

console.log(accentFileMessage(await writeAccentFile()));
