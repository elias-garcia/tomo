import assert from "node:assert/strict";
import { test } from "node:test";
import { topicSlug } from "./topics.ts";

test("topicSlug is lower case, without accents, and safe in a URL", () => {
  assert.equal(topicSlug("Design engineering"), "design-engineering");
  assert.equal(topicSlug("AI"), topicSlug("ai"));
  assert.equal(topicSlug("UI/UX"), "ui-ux");
  assert.equal(topicSlug("C#"), "c");
  assert.equal(topicSlug("Diseño"), "diseno");
  assert.equal(topicSlug("?!"), "");
});
