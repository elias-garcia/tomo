import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import sharp from "sharp";
import {
  checkLogo,
  colouredLogo,
  fixedColours,
  logoPath,
  logoProblems,
} from "./logo.ts";

test("the sample logo has no problems", () => {
  assert.deepEqual(
    logoProblems(
      readFileSync(new URL("../assets/logo.svg", import.meta.url), "utf8"),
    ),
    [],
  );
});

test("fixedColours allows currentColor in any case, none and inherit", () => {
  const source = `<svg><path fill="currentColor"/><path fill='CURRENTCOLOR' stroke="none"/><path style="fill: currentcolor !important; stroke:inherit"/></svg>`;
  assert.deepEqual(fixedColours(source), []);
});

test("fixedColours finds colours in attributes and style attributes", () => {
  const source = `<svg><path fill="#000"/><path style="stroke:rgb(0 0 0);opacity:0.5"/><text color='blue'/><stop stop-color="red"/></svg>`;
  assert.deepEqual(fixedColours(source), [
    `fill="#000"`,
    `color='blue'`,
    `stop-color="red"`,
    "stroke:rgb(0 0 0)",
  ]);
});

test("fixedColours ignores properties that aren't colours", () => {
  const source = `<svg><path fill-rule="evenodd" fill-opacity="0.5" style="stroke-width: 2" fill="currentColor"/></svg>`;
  assert.deepEqual(fixedColours(source), []);
});

const root = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">`;

test("fixedColours and logoProblems ignore comments and text", () => {
  const source = `${root}<desc>Brand color: indigo, id = 1, on="x"</desc><!-- fill="#000" id="a" --><path fill="currentColor"/></svg>`;
  assert.deepEqual(fixedColours(source), []);
  assert.deepEqual(logoProblems(source), []);
});

test("logoProblems needs the SVG namespace and a viewBox", () => {
  const problems = logoProblems(`<svg width="24" height="24"><path/></svg>`);
  assert.equal(problems.length, 2);
  assert.match(problems[0] ?? "", /xmlns/);
  assert.match(problems[1] ?? "", /viewBox/);
});

test("logoProblems reads a > inside an attribute's value as part of it", () => {
  assert.equal(
    logoProblems(`${root}<path aria-label="a > b" fill="#000"/></svg>`).length,
    1,
  );
});

test("logoProblems finds a <title>, xml:id and solid-color", () => {
  assert.equal(logoProblems(`${root}<title>Logo</title></svg>`).length, 1);
  assert.equal(logoProblems(`${root}<path xml:id="a"/></svg>`).length, 1);
  assert.deepEqual(fixedColours(`${root}<path solid-color="red"/></svg>`), [
    `solid-color="red"`,
  ]);
});

test("colouredLogo puts its style inside the root, past a comment after it", () => {
  assert.equal(
    colouredLogo(`<svg><path/></svg >`, "#111111"),
    `<svg><path/><style>:root:not([fill]){fill:currentColor}:root{color:#111111}</style></svg >`,
  );
  assert.equal(
    colouredLogo(`<svg><path/></svg><!-- see </svg> -->`, "#111111"),
    `<svg><path/><style>:root:not([fill]){fill:currentColor}:root{color:#111111}</style></svg>`,
  );
});

test("logoProblems finds a root that takes its colour from outside", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"`;
  assert.equal(logoProblems(`${svg} fill="inherit"><path/></svg>`).length, 1);
  assert.equal(
    logoProblems(`${svg} style="color: currentColor"><path/></svg>`).length,
    1,
  );
  assert.equal(
    logoProblems(`${svg} style="color:inherit"><path/></svg>`).length,
    1,
  );
  assert.deepEqual(
    logoProblems(`${svg} color="currentColor"><path fill="inherit"/></svg>`),
    [],
  );
});

test("logoProblems reads a root with a > in a value and a spaced closing tag", () => {
  assert.deepEqual(
    logoProblems(
      `<svg aria-label="a > b" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path/></svg >`,
    ),
    [],
  );
});

test("logoProblems finds animation, embedded images and HTML, and links", () => {
  for (const inside of [
    `<path><animate attributeName="fill" values="red;blue"/></path>`,
    `<path><set attributeName="fill" to="red"/></path>`,
    `<image href="logo.png"/>`,
    `<foreignObject><div/></foreignObject>`,
    `<a href="/"><path/></a>`,
    `<svg:a href="/"><path/></svg:a>`,
    `<use href="sprite.svg#mark"/>`,
    `<path filter="drop-shadow(0 0 1px red)"/>`,
    `<path style="filter:drop-shadow(0 0 1px red)"/>`,
  ]) {
    assert.equal(logoProblems(`${root}${inside}</svg>`).length, 1, inside);
  }
});

test("logoProblems finds a script and event handlers", () => {
  assert.equal(
    logoProblems(`${root}<script>alert(1)</script></svg>`).length,
    1,
  );
  assert.equal(
    logoProblems(`${root}<path onclick="alert(1)"/></svg>`).length,
    1,
  );
});

test("logoProblems finds a <style> element and ids", () => {
  const problems = logoProblems(
    `${root}<style>path{opacity:.5}</style><clipPath id="clip0"/><g clip-path="url(#clip0)"/></svg>`,
  );
  assert.equal(problems.length, 2);
  assert.match(problems[0] ?? "", /<style> element/);
  assert.match(problems[1] ?? "", /an id/);
});

test("logoProblems reads tag names case-sensitively, as XML does", () => {
  assert.equal(
    logoProblems(
      `<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path/></SVG>`,
    ).length,
    1,
  );
});

test("logoProblems needs a closing </svg> tag", () => {
  assert.equal(logoProblems(`${root.replace(">", "/>")}`).length, 1);
});

test("checkLogo names the file and the fixed colour", () => {
  assert.throws(
    () => checkLogo(`<svg><path fill="#4f46e5"/></svg>`),
    (error: unknown) =>
      error instanceof Error &&
      error.message.includes(logoPath) &&
      error.message.includes(`fill="#4f46e5"`) &&
      error.message.includes("currentColor"),
  );
});

test("colouredLogo sets the colour, and the dark one in dark mode", () => {
  assert.equal(
    colouredLogo(`<svg><path/></svg>\n`, "#111111", "#eeeeee"),
    `<svg><path/><style>:root:not([fill]){fill:currentColor}:root{color:#111111}@media (prefers-color-scheme: dark){:root{color:#eeeeee}}</style></svg>\n`,
  );
  assert.equal(
    colouredLogo(`<svg><path/></svg>`, "#111111"),
    `<svg><path/><style>:root:not([fill]){fill:currentColor}:root{color:#111111}</style></svg>`,
  );
});

async function centreAlpha(svg: string): Promise<number | undefined> {
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const centre =
    (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) *
    info.channels;
  return data[centre + 3];
}

test("colouredLogo fills a shape with no fill, but not inside an outline logo", async () => {
  const square = `<rect x="10" y="10" width="80" height="80" stroke-width="4"/>`;
  const filled = colouredLogo(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${square}</svg>`,
    "#111111",
  );
  const outline = colouredLogo(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="currentColor">${square}</svg>`,
    "#111111",
  );
  assert.equal(await centreAlpha(filled), 255);
  assert.equal(await centreAlpha(outline), 0);
});
