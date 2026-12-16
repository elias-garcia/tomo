import assert from "node:assert/strict";
import { test } from "node:test";
import { readerParts } from "./reader-markdown.ts";

const join = (source: string) =>
  readerParts(source)
    .map(({ text }) => text)
    .join("");

test("readerParts strips MDX comments, components and component tags from prose", () => {
  assert.equal(
    join(
      "Intro.\n\n{/* A note to self */}\n\n<Demo />\n\n<Note>Kept.</Note>\n",
    ),
    "Intro.\n\nKept.\n",
  );
});

test("readerParts never joins a component tag with the lines after it", () => {
  assert.equal(
    join("<Demo\n  speed={2}\n/>\n\nText that stays.\n"),
    "\n\nText that stays.\n",
  );
  assert.equal(
    join("<Note>\nText that stays.\n</Note>\n\nMore that stays.\n\n<Demo />\n"),
    "\nText that stays.\n\nMore that stays.\n\n",
  );
});

test("readerParts strips a component whose props hold backticks or >", () => {
  assert.equal(
    join(
      'Before.\n\n<Demo label={`x`} on={(a) => a} label="a > b" />\n\nAfter.\n',
    ),
    "Before.\n\nAfter.\n",
  );
});

test("readerParts leaves inline code as written", () => {
  assert.equal(
    join("Wrap it in `<Note>` tags.\n"),
    "Wrap it in `<Note>` tags.\n",
  );
});

test("readerParts leaves code blocks as written, but for Shiki's notation", () => {
  const block = [
    "```ts",
    "const a = 1;",
    "",
    "",
    "",
    "const b = 2; // [!code highlight]",
    "// ![not an image](./x.png)",
    "```",
  ].join("\n");
  assert.equal(
    join(`Before.\n\n${block}\n\nAfter.\n`),
    `Before.\n\n${block.replace(" // [!code highlight]", "")}\n\nAfter.\n`,
  );
});

test("readerParts marks which parts are code", () => {
  assert.deepEqual(
    readerParts("Run `npm test`.").map(({ code }) => code),
    [false, true, false],
  );
});

test("readerParts keeps the caption, placeholder and source a component shows", () => {
  assert.equal(
    join('<Quote source="Someone">\n\n> Quoted.\n\n</Quote>\n\nAfter.\n'),
    "\n\n> Quoted.\n\n— Someone\n\nAfter.\n",
  );
  assert.equal(
    join(
      '<Figure caption="A chart.">\n\n![A line](./x.png)\n\n</Figure>\n\n<Figure caption="Soon." placeholder="Diagram: a flow" />\n\n<Demo speed={2} caption="It moves." />\n',
    ),
    "\n\n![A line](./x.png)\n\nA chart.\n\nDiagram: a flow\n\nSoon.\n\nIt moves.\n\n",
  );
});

test("readerParts never joins what a component shows with the text around it", () => {
  assert.equal(
    join('Para.\n<Demo caption="It moves." />\nNext.\n'),
    "Para.\n\nIt moves.\n\nNext.\n",
  );
  assert.equal(
    join('<Quote source="Someone">\n> Quoted.\n</Quote>\nAfter.\n'),
    "\n> Quoted.\n\n— Someone\n\nAfter.\n",
  );
});

test("readerParts reads a shown prop in single quotes", () => {
  assert.equal(join("<Demo caption='It moves.' />\n"), "\n\nIt moves.\n\n");
});
