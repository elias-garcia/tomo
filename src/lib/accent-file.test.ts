import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { accentValues } from "./accent.ts";
import { accentCss, writeIfChanged } from "./accent-file.ts";
import { colourIn, darkRoot, darkStart, themeBlocks } from "./tokens.ts";

const values = accentValues("indigo", { bg: "#ffffff", surface: "#fafafa" });
const css = accentCss("indigo", values);
const blocks = themeBlocks(css, "accent.css");

test("accentCss writes every token's value in its theme's block", () => {
  for (const theme of ["light", "dark"] as const) {
    for (const { token, hex } of values[theme]) {
      assert.equal(colourIn(blocks[theme], theme, token, "accent.css"), hex);
    }
  }
});

test("accentCss uses tokens.css's selectors and names each shade", () => {
  assert.match(css, /^:root \{$/m);
  assert.ok(css.includes(`\n${darkStart} {\n  ${darkRoot} {\n`));
  assert.match(css, /--accent: #[0-9a-f]{6}; \/\* indigo-\d+ \*\//);
});

test("writeIfChanged writes a missing file, then leaves it alone", async () => {
  const directory = await mkdtemp(join(tmpdir(), "accent-file-"));
  const path = join(directory, "accent.css");
  try {
    assert.equal(await writeIfChanged(path, css), true);
    assert.equal(await readFile(path, "utf8"), css);
    assert.equal(await writeIfChanged(path, css), false);
    assert.equal(await writeIfChanged(path, `${css}\n`), true);
  } finally {
    await rm(directory, { recursive: true });
  }
});

test("writeIfChanged rethrows read errors other than a missing file", async () => {
  const directory = await mkdtemp(join(tmpdir(), "accent-file-"));
  try {
    await assert.rejects(
      writeIfChanged(directory, css),
      (error: unknown) =>
        error instanceof Error && "code" in error && error.code !== "ENOENT",
    );
  } finally {
    await rm(directory, { recursive: true });
  }
});
