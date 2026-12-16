import assert from "node:assert/strict";
import { test } from "node:test";
import {
  attachmentAddress,
  previewAddresses,
  unusedImages,
} from "./link-previews-fetch.ts";

test("attachmentAddress reads the attachment's address from the frontmatter", () => {
  assert.equal(
    attachmentAddress(
      "---\r\ntitle: A talk\r\nattachment:\r\n  href: https://example.com/talk\r\n---\n\nText",
      "talks/a.mdx",
    ),
    "https://example.com/talk",
  );
  assert.equal(
    attachmentAddress("---\ntitle: A post\n---\n", "a.mdx"),
    undefined,
  );
});

test("attachmentAddress names a file without frontmatter", () => {
  assert.throws(
    () => attachmentAddress("Text only", "src/content/talks/a.mdx"),
    /src\/content\/talks\/a\.mdx has no frontmatter/,
  );
});

test("attachmentAddress refuses an address that isn't a link", () => {
  assert.throws(() =>
    attachmentAddress("---\nattachment:\n  href: not a link\n---\n", "a.mdx"),
  );
});

test("previewAddresses lists each address once, in code unit order", () => {
  assert.deepEqual(
    previewAddresses([
      "https://example.com/b",
      "https://Example.com/a",
      "https://example.com/b",
      "https://example.com/a",
    ]),
    ["https://Example.com/a", "https://example.com/a", "https://example.com/b"],
  );
});

test("unusedImages lists the images no saved preview points to", () => {
  assert.deepEqual(
    unusedImages(["previews.json", "kept.webp", "old.png", "kept.png"], {
      "https://example.com/a": { title: "A", image: "./kept.webp" },
      "https://example.com/b": { title: "B" },
    }),
    ["old.png", "kept.png"],
  );
});
