import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// Runs Lighthouse in the Chromium that `npm install` brings, so it needs no
// browser installed on the machine. The CLI runs in this Node, not through
// `node_modules/.bin`, so the script works outside `npm run` and on Windows.
const packageAddress = import.meta.resolve("@lhci/cli/package.json");
const manifest: unknown = JSON.parse(
  readFileSync(new URL(packageAddress), "utf8"),
);
if (
  typeof manifest !== "object" ||
  manifest === null ||
  !("bin" in manifest) ||
  typeof manifest.bin !== "object" ||
  manifest.bin === null ||
  !("lhci" in manifest.bin) ||
  typeof manifest.bin.lhci !== "string"
) {
  throw new Error("@lhci/cli's package.json names no lhci command in bin.");
}
const lighthouseCli = fileURLToPath(new URL(manifest.bin.lhci, packageAddress));
const { status, error } = spawnSync(
  process.execPath,
  [
    lighthouseCli,
    "autorun",
    // Without its sandbox, as Playwright launches it for the CV and the
    // accessibility check on every platform, so all three run one browser the
    // same way. On Ubuntu 23.10 and later, AppArmor stops an unpacked
    // Chromium's sandbox from starting; elsewhere, it only loads the local
    // build.
    "--collect.settings.chromeFlags=--no-sandbox",
    ...process.argv.slice(2),
  ],
  // CHROME_PATH, not --collect.chromePath: autorun's healthcheck, which runs
  // first, only reads the variable.
  {
    stdio: "inherit",
    env: { ...process.env, CHROME_PATH: chromium.executablePath() },
  },
);
if (error !== undefined) {
  throw error;
}
process.exitCode = status ?? 1;
