// The logo is src/assets/logo.svg, which the site's owner replaces. The Logo
// component inlines it in the page; the favicon and the app icons colour it
// here. Both set its colour, so the file must draw in currentColor alone.

export const logoPath = "src/assets/logo.svg";

// A one-colour logo is drawn with shapes, groups and text. Every other
// element can bring a colour of its own (gradients, filters, images), load
// another file (<use>), run code (<script>), style the whole page once
// inlined (<style>), show a tooltip (<title>), nest a link in the header's
// link (<a>) or, being HTML, end the page's inline <svg> early. Ids are left
// out with the elements that use them: the page shows the logo twice, in the
// header and the footer, so an id would be duplicated.
const elements = new Set([
  "svg",
  "g",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "desc",
]);

// The presentation properties that draw in one colour, as attributes or in a
// style attribute. Others, like `background-color` or `filter`, paint a
// colour of their own.
const properties = new Set([
  "fill",
  "fill-rule",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-opacity",
  "opacity",
  "color",
  "clip-rule",
  "display",
  "visibility",
  "paint-order",
  "vector-effect",
  "shape-rendering",
  "font-family",
  "font-size",
  "font-style",
  "font-weight",
  "letter-spacing",
  "word-spacing",
  "text-anchor",
  "dominant-baseline",
]);

const attributes = new Set([
  ...properties,
  "style",
  "xmlns",
  "xmlns:xlink",
  "version",
  "viewBox",
  "preserveAspectRatio",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "d",
  "points",
  "pathLength",
  "transform",
  "dx",
  "dy",
  "rotate",
  "textLength",
  "lengthAdjust",
  "xml:space",
  "role",
  "aria-label",
]);

const colourProperties = new Set(["fill", "stroke", "color"]);

// `none` paints nothing and, below the root, `inherit` takes the colour the
// site sets.
const allowedColours = new Set(["currentcolor", "none", "inherit"]);

type Setting = {
  property: string;
  value: string;
  written: string;
  inStyle: boolean;
};

type Tag = { name: string; closing: boolean; settings: Setting[] };

const comment = /<!--[\s\S]*?-->/g;
// The XML declaration, which may open the file.
const declaration = /^﻿?\s*<\?xml\s[\s\S]*?\?>/;
// A processing instruction, a DOCTYPE or CDATA: none draws anything, and a
// stylesheet instruction would style the icons alone.
const markupDeclaration = /<[?!][\s\S]{0,40}/g;
// A tag ends at the first `>` outside quotes: an attribute's value may hold one.
const tagPattern = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
const namePattern = /^<\/?([^\s/>]+)/;
const attributePattern = /([^\s=/>]+)\s*=\s*(["'])([\s\S]*?)\2/g;
const closingTag = /<\/svg\s*>/g;

function normalised(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

function styleSettings(style: string): Setting[] {
  return style
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .map((part) => {
      const colon = part.indexOf(":");
      return {
        property: normalised(colon === -1 ? part : part.slice(0, colon)),
        value: colon === -1 ? "" : normalised(part.slice(colon + 1)),
        written: part,
        inStyle: true,
      };
    });
}

function settings(tag: string): Setting[] {
  return [...tag.matchAll(attributePattern)].flatMap((match) => {
    const property = match[1] ?? "";
    const value = match[3] ?? "";
    const attribute = {
      property,
      value: normalised(value),
      written: match[0],
      inStyle: false,
    };
    return property === "style"
      ? [attribute, ...styleSettings(value)]
      : [attribute];
  });
}

// The tags alone: comments and text, like a <desc>, say nothing about how
// the logo is drawn.
function parse(source: string) {
  const body = source.replace(comment, "").replace(declaration, "");
  const tags: Tag[] = [...body.matchAll(tagPattern)]
    .map((match) => match[0])
    .filter((tag) => !/^<[?!]/.test(tag))
    .map((tag) => ({
      name: namePattern.exec(tag)?.[1] ?? "",
      closing: tag.startsWith("</"),
      settings: settings(tag.replace(namePattern, "")),
    }));
  const declarations = [...body.matchAll(markupDeclaration)].map((match) =>
    normalised(match[0]),
  );
  return { tags, declarations };
}

function isFixedColour({ property, value }: Setting): boolean {
  return (
    colourProperties.has(property) &&
    !allowedColours.has(
      value
        .replace(/!important/i, "")
        .trim()
        .toLowerCase(),
    )
  );
}

// Every colour the SVG sets other than currentColor, as attributes
// (`fill="#000"`) and as CSS (`fill: #000`, in a style attribute).
export function fixedColours(source: string): string[] {
  return parse(source)
    .tags.flatMap((tag) => tag.settings)
    .filter(isFixedColour)
    .map(({ written }) => written);
}

// On the root, `inherit` takes the colour from outside the logo, the link
// around it or nothing, instead of the accent; so does a `color` of
// currentColor in a style attribute, which beats the site's own rule. A
// `color` attribute doesn't: the site's rule beats it.
function takesColourFromOutside({
  property,
  value,
  inStyle,
}: Setting): boolean {
  const colour = value.toLowerCase();
  return (
    (property === "fill" && colour === "inherit") ||
    (property === "color" &&
      inStyle &&
      (colour === "inherit" || colour === "currentcolor"))
  );
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function listed(values: string[]): string {
  return values.join(", ");
}

// favicon.svg is served as a file of its own, which needs the SVG namespace,
// and the page scales the logo to its height, which needs a viewBox.
export function logoProblems(source: string): string[] {
  const { tags, declarations } = parse(source);
  const root = tags[0];
  const last = tags.at(-1);
  if (
    root?.name !== "svg" ||
    root.closing ||
    last?.name !== "svg" ||
    !last.closing
  ) {
    return ["it isn't an SVG with a closing </svg> tag"];
  }
  const rootValue = (property: string) =>
    root.settings.find(
      (setting) => !setting.inStyle && setting.property === property,
    )?.value;
  const all = tags.flatMap((tag) => tag.settings);
  const otherElements = unique(
    tags.filter((tag) => !elements.has(tag.name)).map((tag) => `<${tag.name}>`),
  );
  const otherAttributes = unique(
    all
      .filter(
        ({ property, inStyle }) =>
          !(inStyle ? properties : attributes).has(property),
      )
      .map(({ property, inStyle }) =>
        inStyle ? `${property} in a style` : property,
      ),
  );
  const fixed = all.filter(isFixedColour).map(({ written }) => written);
  const fromOutside = root.settings
    .filter(takesColourFromOutside)
    .map(({ written }) => written);
  return [
    ...(rootValue("xmlns") === "http://www.w3.org/2000/svg"
      ? []
      : [`its <svg> has no xmlns="http://www.w3.org/2000/svg"; add it`]),
    ...(rootValue("viewBox") === undefined
      ? ["its <svg> has no viewBox; add one, so the logo scales to fit"]
      : []),
    ...(fixed.length > 0
      ? [
          `it uses a colour other than currentColor (${listed(fixed)}); draw it in currentColor alone, with opacity for its lighter parts`,
        ]
      : []),
    ...(fromOutside.length > 0
      ? [
          `its <svg> takes its colour from outside (${listed(fromOutside)}); remove that`,
        ]
      : []),
    ...(otherElements.length > 0
      ? [
          `it has elements a one-colour logo can't use (${listed(otherElements)}); draw it with shapes, groups and text alone`,
        ]
      : []),
    ...(otherAttributes.length > 0
      ? [
          `it has attributes a one-colour logo can't use (${listed(otherAttributes)}); remove them, and anything that relies on them`,
        ]
      : []),
    ...(declarations.length > 0
      ? [
          `it has a processing instruction, a DOCTYPE or CDATA (${listed(declarations)}); remove it`,
        ]
      : []),
  ];
}

export function checkLogo(source: string): string {
  const problems = logoProblems(source);
  if (problems.length > 0) {
    throw new Error(
      `${logoPath} can't be the logo: ${problems.join("; and ")}. The site colours the logo in the accent.`,
    );
  }
  return source;
}

// With a dark colour, it follows the visitor's colour scheme. A shape with
// no fill of its own takes currentColor too, unless the root sets one, like
// an outline logo's fill="none". A <style> applies to the whole SVG
// wherever it sits, so it goes before the root's closing tag, which a
// comment can't then hide.
export function colouredLogo(
  source: string,
  colour: string,
  darkColour?: string,
): string {
  const dark =
    darkColour === undefined
      ? ""
      : `@media (prefers-color-scheme: dark){:root{color:${darkColour}}}`;
  const style = `<style>:root:not([fill]){fill:currentColor}:root{color:${colour}}${dark}</style>`;
  const logo = source.replace(comment, "");
  const end = [...logo.matchAll(closingTag)].at(-1)?.index ?? logo.length;
  return `${logo.slice(0, end)}${style}${logo.slice(end)}`;
}
