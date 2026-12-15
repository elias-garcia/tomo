import { spawnSync } from "node:child_process";
import { chromium } from "playwright";

// Runs Lighthouse in the Chromium that `npm install` brings, so it needs no
// browser installed on the machine.
const { status, error } = spawnSync(
  "lhci",
  ["autorun", `--collect.chromePath=${chromium.executablePath()}`],
  { stdio: "inherit" },
);
if (error !== undefined) {
  throw error;
}
process.exitCode = status ?? 1;
