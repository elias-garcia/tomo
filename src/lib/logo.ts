// The logo is src/assets/logo.svg, which the site's owner replaces. The Logo
// component inlines it in the page; the favicon and the app icons colour it
// here. Both set its colour, so the file must draw in currentColor alone.

export const logoPath = "src/assets/logo.svg";

const colourProperties = [
  "fill",
  "stroke",
  "color",
  "stop-color",
  "flood-color",
  "lighting-color",
  "solid-color",
];

// `none` paints nothing and, below the root, `inherit` takes the colour the
// site sets.
const allowedValues = new Set(["currentcolor", "none", "inherit"]);

const property = `(?<![\\w-])(${colourProperties.join("|")})`;
const attribute = new RegExp(`${property}\\s*=\\s*(["'])(.*?)\\2`, "gi");
const declaration = new RegExp(`${property}\\s*:\\s*([^;"'}]+)`, "gi");

function withoutComments(source: string): string {
  return source
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
}

// A tag ends at the first `>` outside quotes: an attribute's value may hold one.
const tag = /<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
// SVG is XML, so its tag names are case-sensitive.
const rootTag = /<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/;
const closingTag = /<\/svg\s*>/g;

// Whether the markup has one of these elements, with or without a namespace
// prefix like `svg:`.
function hasElement(markup: string, names: string): boolean {
  return new RegExp(`<(?:[\\w-]+:)?(?:${names})[\\s/>]`).test(markup);
}

// The tags alone: comments and text, like a <desc>, say nothing about how
// the logo is drawn.
function tags(source: string): string {
  return [...withoutComments(source).matchAll(tag)]
    .map((match) => match[0])
    .join("");
}

// Every colour the markup sets, as attributes (`fill="#000"`) and as CSS
// (`fill: #000`, in a style attribute).
function colourSettings(markup: string) {
  const attributes = [...markup.matchAll(attribute)].map((match) => ({
    inStyle: false,
    property: (match[1] ?? "").toLowerCase(),
    written: match[0],
    value: match[3] ?? "",
  }));
  const declarations = [...markup.matchAll(declaration)].map((match) => ({
    inStyle: true,
    property: (match[1] ?? "").toLowerCase(),
    written: match[0].trim(),
    value: match[2] ?? "",
  }));
  return [...attributes, ...declarations].map((setting) => ({
    ...setting,
    value: setting.value
      .replace(/!important/i, "")
      .trim()
      .toLowerCase(),
  }));
}

// Every colour the SVG sets other than currentColor.
export function fixedColours(source: string): string[] {
  return fixedColoursIn(tags(source));
}

function fixedColoursIn(markup: string): string[] {
  return colourSettings(markup)
    .filter(({ value }) => !allowedValues.has(value))
    .map(({ written }) => written);
}

// On the root, `inherit` takes the colour from outside the logo, the link
// around it or nothing, instead of the accent; so does a `color` of
// currentColor in a style attribute, which beats the site's own rule. A
// `color` attribute doesn't: the site's rule beats it.
function rootColoursFromOutside(root: string): string[] {
  return colourSettings(root)
    .filter(
      ({ inStyle, property, value }) =>
        (value === "inherit" && (inStyle || property !== "color")) ||
        (inStyle && property === "color" && value === "currentcolor"),
    )
    .map(({ written }) => written);
}

// favicon.svg is served as a file of its own, which needs the SVG namespace,
// and the page scales the logo to its height, which needs a viewBox. The page
// inlines the logo twice, in the header and the footer, so an id would be
// duplicated, a <style> element would style the whole page, a <title> would
// show as a tooltip over a logo that's only decoration, and the
// Content-Security-Policy blocks a <script> and event handlers. The logo sits
// inside the header's link, which can't hold another.
export function logoProblems(source: string): string[] {
  const markup = tags(source);
  const root = rootTag.exec(markup)?.[0];
  if (root === undefined || !markup.match(closingTag)) {
    return ["it isn't an SVG with a closing </svg> tag"];
  }
  const fixed = fixedColoursIn(markup);
  const fromOutside = rootColoursFromOutside(root);
  return [
    ...(/\sxmlns\s*=\s*(["'])http:\/\/www\.w3\.org\/2000\/svg\1/.test(root)
      ? []
      : [`its <svg> has no xmlns="http://www.w3.org/2000/svg"; add it`]),
    ...(/\sviewBox\s*=/.test(root)
      ? []
      : ["its <svg> has no viewBox; add one, so the logo scales to fit"]),
    ...(fixed.length > 0
      ? [
          `it uses a colour other than currentColor (${fixed.join(", ")}); draw it in currentColor alone, with opacity for its lighter parts`,
        ]
      : []),
    ...(fromOutside.length > 0
      ? [
          `its <svg> takes its colour from outside (${fromOutside.join(", ")}); remove that`,
        ]
      : []),
    ...(hasElement(markup, "animate\\w*|set")
      ? ["it's animated; remove the animation"]
      : []),
    ...(hasElement(markup, "image|foreignObject|use")
      ? [
          "it embeds an image, HTML or another file, which can't take the accent; draw it in shapes",
        ]
      : []),
    ...(/(?<![\w:-])filter\s*[=:]/i.test(markup)
      ? [
          "it has a filter, like a shadow, which can't take the accent; remove it",
        ]
      : []),
    ...(hasElement(markup, "a")
      ? ["it has a link, which the header's link can't hold; remove it"]
      : []),
    ...(hasElement(markup, "style")
      ? ["it has a <style> element; use attributes instead"]
      : []),
    ...(hasElement(markup, "title")
      ? ["it has a <title>, which shows as a tooltip; remove it"]
      : []),
    ...(hasElement(markup, "script") || /(?<![\w:-])on\w+\s*=/i.test(markup)
      ? ["it has a script or an event handler; remove it"]
      : []),
    ...(/(?<![\w:-])(xml:)?id\s*=/i.test(markup)
      ? [
          "it has an id; remove ids, and the clip paths, masks or gradients that use them",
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
  const logo = withoutComments(source);
  const end = [...logo.matchAll(closingTag)].at(-1)?.index ?? logo.length;
  return `${logo.slice(0, end)}${style}${logo.slice(end)}`;
}
