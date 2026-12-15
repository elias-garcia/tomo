import { XMLBuilder, XMLParser, XMLValidator } from "fast-xml-parser";

// The logo is src/assets/logo.svg, which the site's owner replaces. The Logo
// component inlines it in the page; the favicon and the app icons colour it
// here. Both set its colour, so the file must draw in currentColor alone.

export const logoPath = "src/assets/logo.svg";

const svgNamespace = "http://www.w3.org/2000/svg";
const xlinkNamespace = "http://www.w3.org/1999/xlink";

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

// The root's own attributes, with the only value each may have, if any.
const rootAttributes = new Map<string, string | undefined>([
  ["xmlns", svgNamespace],
  ["xmlns:xlink", xlinkNamespace],
  ["version", undefined],
  ["viewBox", undefined],
  ["preserveAspectRatio", undefined],
]);

const colourProperties = new Set(["fill", "stroke", "color"]);

// `none` paints nothing and, below the root, `inherit` takes the colour the
// site sets.
const allowedColours = new Set(["currentcolor", "none", "inherit"]);

// The file as it is written: attribute values and text as they are, with
// entities unresolved so they can be checked, and comments, CDATA and
// processing instructions kept, so colouredLogo writes the file back whole.
const xmlOptions = {
  preserveOrder: true,
  ignoreAttributes: false,
  attributeNamePrefix: "",
  commentPropName: "#comment",
  cdataPropName: "#cdata",
  parseAttributeValue: false,
  parseTagValue: false,
  trimValues: false,
  processEntities: false,
  suppressEmptyNode: true,
} as const;

type Setting = {
  property: string;
  value: string;
  written: string;
  inStyle: boolean;
};

type XmlNode =
  | {
      kind: "element";
      name: string;
      attributes: [string, string][];
      children: XmlNode[];
    }
  | { kind: "instruction"; name: string }
  | { kind: "text"; value: string }
  | { kind: "cdata" }
  | { kind: "comment" };

type Element = Extract<XmlNode, { kind: "element" }>;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// fast-xml-parser's ordered tree: each entry is `{ name: children }`, with
// the attributes under ":@".
function toNodes(tree: unknown): XmlNode[] {
  if (!Array.isArray(tree)) {
    return [];
  }
  return tree.filter(isRecord).map((entry): XmlNode => {
    const name = Object.keys(entry).find((key) => key !== ":@") ?? "";
    if (name.startsWith("?")) {
      return { kind: "instruction", name: name.slice(1) };
    }
    if (name === "#cdata") {
      return { kind: "cdata" };
    }
    if (name === "#text") {
      return { kind: "text", value: String(entry[name]) };
    }
    if (name.startsWith("#")) {
      return { kind: "comment" };
    }
    const attributeEntries = entry[":@"];
    return {
      kind: "element",
      name,
      attributes: isRecord(attributeEntries)
        ? Object.entries(attributeEntries).map(([attribute, value]) => [
            attribute,
            String(value),
          ])
        : [],
      children: toNodes(entry[name]),
    };
  });
}

function descendants(nodes: XmlNode[]): XmlNode[] {
  return nodes.flatMap((node) =>
    node.kind === "element" ? [node, ...descendants(node.children)] : [node],
  );
}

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

function settings(element: Element): Setting[] {
  return element.attributes.flatMap(([property, value]) => {
    const attribute = {
      property,
      value: normalised(value),
      written: `${property}="${value}"`,
      inStyle: false,
    };
    return property === "style"
      ? [attribute, ...styleSettings(value)]
      : [attribute];
  });
}

function colour({ value }: Setting): string {
  return value
    .replace(/!\s*important$/i, "")
    .trim()
    .toLowerCase();
}

function isFixedColour(setting: Setting): boolean {
  return (
    colourProperties.has(setting.property) &&
    !allowedColours.has(colour(setting))
  );
}

// On the root, `inherit` takes the colour from outside the logo, the link
// around it or nothing, instead of the accent; so does a `color` of
// currentColor in a style attribute, which beats the site's own rule. A
// `color` attribute doesn't: the site's rule beats it.
function takesColourFromOutside(setting: Setting): boolean {
  const value = colour(setting);
  return setting.property === "color"
    ? setting.inStyle && (value === "inherit" || value === "currentcolor")
    : colourProperties.has(setting.property) && value === "inherit";
}

const svgNumber = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;

function isViewBox(value: string | undefined): boolean {
  const parts = (value ?? "").trim().split(/\s*,\s*|\s+/);
  const [, , width = 0, height = 0] = parts.map(Number);
  return (
    parts.length === 4 &&
    parts.every((part) => svgNumber.test(part)) &&
    width > 0 &&
    height > 0
  );
}

// XML's own entities and character references; any other `&` is an error.
const entity = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/;

// fast-xml-parser lets through what XML doesn't: a < in an attribute's
// value, an `&` that starts no entity XML knows, and an XML declaration
// anywhere but at the start.
function laxXml(nodes: XmlNode[]): string[] {
  const all = descendants(nodes);
  const values = all.flatMap((node) =>
    node.kind === "element"
      ? node.attributes.map(([, value]) => value)
      : node.kind === "text"
        ? [node.value]
        : [],
  );
  return [
    ...(all.some(
      (node) =>
        node.kind === "element" &&
        node.attributes.some(([, value]) => value.includes("<")),
    )
      ? ["an attribute's value has a <"]
      : []),
    ...(values.some((value) => entity.test(value))
      ? ["an & starts no entity XML knows; write &amp;"]
      : []),
    ...(all.some(
      (node, index) =>
        node.kind === "instruction" && node.name === "xml" && index > 0,
    )
      ? ["the <?xml ?> declaration isn't at the start"]
      : []),
  ];
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function listed(values: string[]): string {
  return values.join(", ");
}

function parse(source: string): XmlNode[] {
  return toNodes(new XMLParser(xmlOptions).parse(source));
}

// Every colour the SVG sets other than currentColor, as attributes
// (`fill="#000"`) and as CSS (`fill: #000`, in a style attribute).
export function fixedColours(source: string): string[] {
  return descendants(parse(source))
    .filter((node) => node.kind === "element")
    .flatMap(settings)
    .filter(isFixedColour)
    .map(({ written }) => written);
}

// favicon.svg is served as a file of its own and the icons are drawn from
// it, both read as XML, which needs it well-formed and in the SVG namespace;
// the page scales the logo to its height, which needs a viewBox.
export function logoProblems(source: string): string[] {
  const validation = XMLValidator.validate(source);
  if (validation !== true) {
    return [
      `it isn't well-formed XML (${validation.err.msg}, line ${String(validation.err.line)})`,
    ];
  }
  const nodes = parse(source);
  const all = descendants(nodes);
  const lax = laxXml(nodes);
  if (lax.length > 0) {
    return [`it isn't well-formed XML (${listed(lax)})`];
  }
  const roots = nodes.filter((node) => node.kind === "element");
  const [root] = roots;
  if (root === undefined || root.name !== "svg" || roots.length > 1) {
    return ["it isn't a single <svg> element"];
  }
  const children = descendants(root.children).filter(
    (node) => node.kind === "element",
  );
  const otherElements = unique(
    children
      .filter((element) => !elements.has(element.name))
      .map((element) => `<${element.name}>`),
  );
  const rootSettings = settings(root);
  const childSettings = children.flatMap(settings);
  const otherAttributes = unique([
    ...rootSettings
      .filter(
        ({ property, value, inStyle }) =>
          !inStyle &&
          !attributes.has(property) &&
          !(
            rootAttributes.has(property) &&
            [undefined, value].includes(rootAttributes.get(property))
          ),
      )
      .map(({ property }) => property),
    ...[...rootSettings, ...childSettings]
      .filter(({ property, inStyle }) => inStyle && !properties.has(property))
      .map(({ property }) => `${property} in a style`),
    ...childSettings
      .filter(({ property, inStyle }) => !inStyle && !attributes.has(property))
      .map(({ property }) => property),
  ]);
  const fixed = [...rootSettings, ...childSettings]
    .filter(isFixedColour)
    .map(({ written }) => written);
  const fromOutside = rootSettings
    .filter(takesColourFromOutside)
    .map(({ written }) => written);
  // fast-xml-parser drops a DOCTYPE from its tree. Once no attribute's value
  // holds a <, one can only be in a comment, which is taken out first.
  const declarations = [
    ...(/<!DOCTYPE/i.test(source.replace(/<!--[\s\S]*?-->/g, ""))
      ? ["a DOCTYPE"]
      : []),
    ...all.flatMap((node) =>
      node.kind === "instruction" && node.name !== "xml"
        ? [`<?${node.name}?>`]
        : [],
    ),
    ...(all.some((node) => node.kind === "cdata") ? ["CDATA"] : []),
  ];
  const rootValue = new Map(root.attributes);
  return [
    ...(rootValue.get("xmlns") === svgNamespace
      ? []
      : [`its <svg> has no xmlns="${svgNamespace}"; add it`]),
    ...(isViewBox(rootValue.get("viewBox"))
      ? []
      : [
          "its <svg> has no viewBox of four numbers; add one, so the logo scales to fit",
        ]),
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
      ? [`it has ${listed(unique(declarations))}; remove it`]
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
// wherever it sits, so it's added as the root's last child.
export function colouredLogo(
  source: string,
  colour: string,
  darkColour?: string,
): string {
  const dark =
    darkColour === undefined
      ? ""
      : `@media (prefers-color-scheme: dark){:root{color:${darkColour}}}`;
  const style = {
    style: [
      {
        "#text": `:root:not([fill]){fill:currentColor}:root{color:${colour}}${dark}`,
      },
    ],
  };
  const tree: unknown = new XMLParser(xmlOptions).parse(source);
  const entries = Array.isArray(tree) ? tree.filter(isRecord) : [];
  const withStyle = entries.map((entry) => {
    const children = entry.svg;
    return Array.isArray(children)
      ? { ...entry, svg: [...children, style] }
      : entry;
  });
  return String(new XMLBuilder(xmlOptions).build(withStyle));
}
