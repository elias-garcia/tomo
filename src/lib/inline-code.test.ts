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

// Runs the Writing script as the browser would, on a page reached from
// `from`; `list` is whether this page is one of Writing's list pages.
function runWritingScript(options: {
  from?: string;
  list: boolean;
  type?: string;
  arriving?: boolean;
}) {
  const dataset: Record<string, string> = {
    ...(options.list ? { writingList: "" } : {}),
    ...(options.arriving ? { arrive: "" } : {}),
  };
  const navigation =
    options.from === undefined
      ? undefined
      : {
          activation: {
            from: { url: `https://example.com${options.from}` },
            navigationType: options.type ?? "push",
          },
        };
  const run = new Function("window", "document", writingInPlaceScript);
  run({ navigation }, { documentElement: { dataset } });
  return "inPlace" in dataset;
}

test("the Writing script marks only moves between Writing's list pages", () => {
  assert.ok(runWritingScript({ from: "/writing", list: true }));
  assert.ok(runWritingScript({ from: "/writing/topics/design", list: true }));
  // Leaving the list, or coming to it from elsewhere.
  assert.ok(!runWritingScript({ from: "/writing", list: false }));
  assert.ok(!runWritingScript({ from: "/", list: true }));
  assert.ok(!runWritingScript({ from: "/writing/a-post", list: true }));
  // A reload or an arrival plays the entrance.
  assert.ok(
    !runWritingScript({ from: "/writing", list: true, type: "reload" }),
  );
  assert.ok(
    !runWritingScript({ from: "/writing", list: true, arriving: true }),
  );
  // Without the Navigation API, nothing says where the visitor came from.
  assert.ok(!runWritingScript({ list: true }));
});
