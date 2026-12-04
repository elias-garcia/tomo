import assert from "node:assert/strict";
import { test } from "node:test";
import {
  arrivalScript,
  searchShortcutScript,
  writingInPlaceScript,
} from "./inline-code.ts";

// The scripts are strings, so nothing else checks that they parse.
test("every inline script is valid JavaScript", () => {
  for (const script of [
    arrivalScript,
    searchShortcutScript,
    writingInPlaceScript,
  ]) {
    assert.doesNotThrow(() => new Function(script));
  }
});

test("the Writing script's pattern matches Writing and topic pages only", () => {
  const pattern = /\/\^(.+)\$\//.exec(writingInPlaceScript)?.[1];
  assert.ok(pattern);
  const writing = new RegExp(`^${pattern}$`);
  assert.ok(writing.test("/writing"));
  assert.ok(writing.test("/writing/topics/design"));
  assert.ok(!writing.test("/writing/a-post"));
  assert.ok(!writing.test("/"));
});
