import assert from "node:assert/strict";
import { test } from "node:test";
import { domain } from "./domain.ts";

test("domain drops www", () => {
  assert.equal(domain("https://www.youtube.com/watch?v=one"), "youtube.com");
  assert.equal(domain("https://blog.example.com/a"), "blog.example.com");
});
