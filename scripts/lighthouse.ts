import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// Runs Lighthouse in the Chromium that `npm install` brings, so it needs no
// browser installed on the machine. The CLI runs in this Node, not through
// `node_modules/.bin`, so the script works outside `npm run` and on Windows.
const packageAddress = import.meta.resolve("@lhci/cli/package.json");
const { bin }: { bin: { lhci: string } } = JSON.parse(
  readFileSync(new URL(packageAddress), "utf8"),
);
const lighthouseCli = fileURLToPath(new URL(bin.lhci, packageAddress));
const { status, error } = spawnSync(
  process.execPath,
  [
    lighthouseCli,
    "autorun",
    // Without its sandbox on Linux, as Playwright launches it: on Ubuntu 23.10
    // and later, AppArmor stops an unpacked Chromium's sandbox from starting.
    ...(process.platform === "linux"
      ? ["--collect.settings.chromeFlags=--no-sandbox"]
      : []),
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
