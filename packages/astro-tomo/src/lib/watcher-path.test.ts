import assert from "node:assert/strict";
import { test } from "node:test";
import { watcherPath } from "./watcher-path.ts";

test("watcherPath turns Windows separators into forward slashes", () => {
  assert.equal(
    watcherPath("C:\\site\\src\\content\\interface\\search.yaml", true),
    "C:/site/src/content/interface/search.yaml",
  );
});

test("watcherPath keeps a backslash in a POSIX file name", () => {
  assert.equal(
    watcherPath("/home/site/a\\b.yaml", false),
    "/home/site/a\\b.yaml",
  );
});
