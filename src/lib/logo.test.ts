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

const root = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">`;

test("the sample logo has no problems", () => {
  assert.deepEqual(
    logoProblems(
      readFileSync(new URL("../assets/logo.svg", import.meta.url), "utf8"),
    ),
    [],
  );
});

test("logoProblems allows an XML declaration, comments, text and an outline logo", () => {
  const source = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Generator: a design tool, fill="#000" id="a" -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
  <desc>Brand color: indigo, id = 1, on="x"</desc>
  <path d="M4 4h16v16H4z" style="stroke-linecap: round; opacity: .5"/>
  <text x="2" y="20" font-size="4" fill="currentColor">Acme <tspan>Co</tspan></text>
</svg>
`;
  assert.deepEqual(logoProblems(source), []);
});

test("fixedColours allows currentColor in any case, none and inherit", () => {
  const source = `<svg><path fill="currentColor"/><path fill='CURRENTCOLOR' stroke="none"/><path style="fill: currentcolor !important; stroke:inherit"/></svg>`;
  assert.deepEqual(fixedColours(source), []);
});

test("fixedColours finds colours in attributes and style attributes", () => {
  const source = `<svg><path fill="#000"/><path style="stroke:rgb(0 0 0);opacity:0.5"/><text color='blue'/><path fill="
    #fff"/></svg>`;
  assert.deepEqual(fixedColours(source), [
    `fill="#000"`,
    "stroke:rgb(0 0 0)",
    `color="blue"`,
    `fill="\n    #fff"`,
  ]);
});

test("fixedColours ignores properties that aren't colours", () => {
  const source = `<svg><path fill-rule="evenodd" fill-opacity="0.5" style="stroke-width: 2" fill="currentColor"/></svg>`;
  assert.deepEqual(fixedColours(source), []);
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
  assert.deepEqual(
    logoProblems(
      `<svg aria-label="a > b" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path/></svg >`,
    ),
    [],
  );
});

test("logoProblems finds a root that takes its colour from outside", () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"`;
  for (const setting of [
    `fill="inherit"`,
    `style="fill: inherit"`,
    `style="color: currentColor"`,
    `style="color:inherit"`,
    `style="color: currentColor !important"`,
    `style="fill: inherit !important"`,
    `stroke="inherit"`,
  ]) {
    assert.equal(
      logoProblems(`${svg} ${setting}><path/></svg>`).length,
      1,
      setting,
    );
  }
  assert.deepEqual(
    logoProblems(`${svg} color="currentColor"><path fill="inherit"/></svg>`),
    [],
  );
});

test("logoProblems names the elements a one-colour logo can't use", () => {
  for (const inside of [
    `<title>Logo</title>`,
    `<style>path{opacity:.5}</style>`,
    `<script>alert(1)</script>`,
    `<path><animate attributeName="fill" values="red;blue"/></path>`,
    `<path><set attributeName="fill" to="red"/></path>`,
    `<image href="logo.png"/>`,
    `<foreignObject><div/></foreignObject>`,
    `<a href="/"><path/></a>`,
    `<svg:a href="/"><path/></svg:a>`,
    `<use href="sprite.svg#mark"/>`,
    `<linearGradient><stop stop-color="red"/></linearGradient>`,
    `<img href="x.png"/>`,
    `<font color="red">A</font>`,
  ]) {
    assert.ok(
      logoProblems(`${root}${inside}</svg>`).some((problem) =>
        problem.includes("elements"),
      ),
      inside,
    );
  }
});

test("logoProblems names the attributes a one-colour logo can't use", () => {
  for (const inside of [
    `<path id="a"/>`,
    `<path xml:id="a"/>`,
    `<path onclick="alert(1)"/>`,
    `<path class="mark"/>`,
    `<path filter="drop-shadow(0 0 1px red)"/>`,
    `<path style="filter:drop-shadow(0 0 1px red)"/>`,
    `<g clip-path="url(#clip0)"/>`,
    `<path solid-color="red"/>`,
  ]) {
    const problems = logoProblems(`${root}${inside}</svg>`);
    assert.equal(problems.length, 1, inside);
    assert.match(problems[0] ?? "", /attributes/, inside);
  }
  assert.match(
    logoProblems(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" style="background-color: rgb(255, 255, 255)"><path/></svg>`,
    )[0] ?? "",
    /background-color in a style/,
  );
});

test("logoProblems finds processing instructions, a DOCTYPE and CDATA", () => {
  for (const before of [
    `<?xml-stylesheet href="logo.css"?>`,
    `<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">`,
  ]) {
    assert.equal(
      logoProblems(`${before}${root}<path/></svg>`).length,
      1,
      before,
    );
  }
  assert.equal(
    logoProblems(`${root}<text><![CDATA[Acme]]></text></svg>`).length,
    1,
  );
});

test("logoProblems needs well-formed XML with a single <svg>", () => {
  for (const source of [
    `${root}<path fill=red/></svg>`,
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"/>`,
    `${root}<path aria-label="<!--"/><rect fill="red"/><path aria-label="-->"/></svg>`,
    `${root}<path/></svg>${root}<path/></svg>`,
    `${root}<path>`,
    `${root}<text>A&nbsp;B</text></svg>`,
    `${root}<path aria-label="A & B"/></svg>`,
    `${root}<?xml version="1.0"?><path/></svg>`,
  ]) {
    assert.equal(logoProblems(source).length, 1, source);
  }
});

test("logoProblems needs a viewBox of four numbers", () => {
  for (const viewBox of ["", "0 0 24", "0 0 0 24", "a b c d", "0x0 0 24 24"]) {
    assert.match(
      logoProblems(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"/>`,
      )[0] ?? "",
      /viewBox/,
      viewBox,
    );
  }
});

test("logoProblems allows XML's entities, a viewBox with commas and a spaced !important", () => {
  assert.deepEqual(
    logoProblems(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0,0, 24 2.4e1"><text aria-label="A &amp; B">A &#169; &#xA9; &lt;B&gt;</text><path style="fill: currentColor ! important"/><!-- <!DOCTYPE svg> --></svg>`,
    ),
    [],
  );
});

test("logoProblems allows the namespaces only on the root", () => {
  assert.deepEqual(
    logoProblems(
      `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24"><path/></svg>`,
    ),
    [],
  );
  assert.equal(
    logoProblems(
      `${root}<g xmlns="http://www.w3.org/1999/xhtml"><path/></g></svg>`,
    ).length,
    1,
  );
});

test("logoProblems reads tag names case-sensitively, as XML does", () => {
  assert.equal(
    logoProblems(
      `<SVG xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path/></SVG>`,
    ).length,
    1,
  );
});

test("checkLogo names the file and the fixed colour", () => {
  assert.throws(
    () => checkLogo(`${root}<path fill="#4f46e5"/></svg>`),
    (error: unknown) =>
      error instanceof Error &&
      error.message.includes(logoPath) &&
      error.message.includes(`fill="#4f46e5"`) &&
      error.message.includes("currentColor"),
  );
});

test("colouredLogo adds its style as the root's last child", () => {
  assert.equal(
    colouredLogo(
      `<?xml version="1.0"?>\n<svg viewBox="0 0 1 1"><path d="M0 0" aria-label="A &amp; B"/><!-- see </svg> --></svg>\n`,
      "#111111",
      "#eeeeee",
    ),
    `<?xml version="1.0"?><svg viewBox="0 0 1 1"><path d="M0 0" aria-label="A &amp; B"/><!-- see </svg> --><style>:root:not([fill]){fill:currentColor}:root{color:#111111}@media (prefers-color-scheme: dark){:root{color:#eeeeee}}</style></svg>`,
  );
  assert.equal(
    colouredLogo(`<svg><path/></svg>`, "#111111"),
    `<svg><path/><style>:root:not([fill]){fill:currentColor}:root{color:#111111}</style></svg>`,
  );
});

async function centrePixel(svg: string): Promise<number[]> {
  const { data, info } = await sharp(Buffer.from(svg))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const centre =
    (Math.floor(info.height / 2) * info.width + Math.floor(info.width / 2)) *
    info.channels;
  return [...data.subarray(centre, centre + 4)];
}

test("colouredLogo paints a shape with no fill in the colour, but not inside an outline logo", async () => {
  const square = `<rect x="10" y="10" width="80" height="80" stroke-width="4"/>`;
  const filled = colouredLogo(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${square}</svg>`,
    "#336699",
  );
  const drawn = colouredLogo(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect x="10" y="10" width="80" height="80" fill="currentColor"/></svg>`,
    "#336699",
  );
  const outline = colouredLogo(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" stroke="currentColor">${square}</svg>`,
    "#336699",
  );
  assert.deepEqual(await centrePixel(filled), [0x33, 0x66, 0x99, 255]);
  assert.deepEqual(await centrePixel(drawn), [0x33, 0x66, 0x99, 255]);
  assert.equal((await centrePixel(outline))[3], 0);
});
