import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { ifPresent } from "./if-present.ts";

describe("ifPresent", () => {
  let root: URL;
  let folder: string;

  before(async () => {
    folder = await mkdtemp(join(tmpdir(), "if-present-"));
    await mkdir(join(folder, "src/content/writing"), { recursive: true });
    root = pathToFileURL(`${folder}/`);
  });

  after(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  const run = async (path: string) => {
    const calls: string[] = [];
    const loader = ifPresent(path, {
      name: "glob",
      load: async () => {
        calls.push("load");
      },
    });
    await loader.load({
      config: { root },
      store: { clear: () => calls.push("clear") },
    });
    return { name: loader.name, calls };
  };

  it("loads through the wrapped loader when the path exists", async () => {
    assert.deepEqual(await run("src/content/writing"), {
      name: "glob",
      calls: ["load"],
    });
  });

  it("clears the store, without the wrapped loader, when the path is missing", async () => {
    assert.deepEqual(await run("src/content/projects"), {
      name: "glob",
      calls: ["clear"],
    });
  });
});
