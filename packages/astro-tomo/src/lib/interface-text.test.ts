import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { overrideText, parseText } from "./interface-text.ts";

const theme = {
  button: "Search the site",
  input: { label: "Search posts", labelWithoutPosts: "Search the site" },
  keywords: ["one", "two"],
};
const file = "src/content/interface/search.yaml";

describe("overrideText", () => {
  it("keeps the theme's text when the site sets nothing", () => {
    assert.deepEqual(overrideText(theme, {}, file), theme);
  });

  it("replaces only the keys the site sets, at any depth", () => {
    assert.deepEqual(
      overrideText(theme, { input: { label: "Find a post" } }, file),
      {
        ...theme,
        input: { label: "Find a post", labelWithoutPosts: "Search the site" },
      },
    );
  });

  it("replaces a list whole", () => {
    assert.deepEqual(overrideText(theme, { keywords: ["three"] }, file), {
      ...theme,
      keywords: ["three"],
    });
  });

  it("stops at a key the theme doesn't have, naming it and the file", () => {
    assert.throws(
      () => overrideText(theme, { input: { lable: "Find" } }, file),
      {
        message:
          "src/content/interface/search.yaml sets `input.lable`, which the theme's text doesn't have.",
      },
    );
  });

  it("doesn't change the theme's text", () => {
    overrideText(theme, { input: { label: "Find a post" } }, file);
    assert.equal(theme.input.label, "Search posts");
  });
});

describe("parseText", () => {
  it("reads a map of keys to text", () => {
    assert.deepEqual(parseText("button: Find\n", file), { button: "Find" });
  });

  it("sets nothing for an empty file", () => {
    assert.deepEqual(parseText("", file), {});
  });

  it("stops at invalid YAML, naming the file", () => {
    assert.throws(() => parseText("button: [Find\n", file), {
      message: /^src\/content\/interface\/search\.yaml isn't valid YAML: /,
    });
  });

  it("stops at a file that isn't a map, naming it", () => {
    assert.throws(() => parseText("- Find\n", file), {
      message: "src/content/interface/search.yaml isn't a map of keys to text.",
    });
  });
});
