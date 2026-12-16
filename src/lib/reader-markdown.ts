import { quoteSource } from "./format.ts";

// A post's MDX as plain Markdown for readers away from the page (the Copy
// page button and /writing/<post>.md). Code is left as written: only the
// prose around it loses what's for the page.

export type Part = { readonly code: boolean; readonly text: string };

const fence = /(^```[\s\S]*?^```$)/m;

// Inline code: one or two backticks, and never across lines.
const inlineCode = /(``[^\n]+?``|`[^`\n]+`)/;

// MDX comments ({/* … */}). They may hold backticks, so they go before
// inline code is set apart.
const mdxComment = /\{\/\*[\s\S]*?\*\/\}/g;

// A component's props, with `>` allowed inside braces or quotes.
const props = String.raw`(?<props>(?:\{[^}]*\}|"[^"]*"|'[^']*'|[^>{"'])*)`;

// Components on lines of their own: one that closes itself
// (<EasingDemo … />), and one with content whose tags each take a whole
// line (<Figure …>, the content, </Figure>). Their props may hold
// backticks, so they go before inline code is set apart. A component with
// content is matched only when no code block and no other component with
// content sits inside it; otherwise only its tags go, and the text it shows
// from its props with them. A <Figure> takes content or a placeholder,
// never both, so both are kept as written.
const selfClosingComponent = new RegExp(
  String.raw`^<[A-Z]\w*${props}\/>$`,
  "gm",
);
const blockComponent = new RegExp(
  String.raw`^<(?<name>[A-Z]\w*)${props}>$(?<content>[\s\S]*?)^<\/\k<name>>$`,
  "gm",
);

// The props whose text the page shows next to a component, in the order
// it shows them, and how the text reads on its own.
const shownProps = [
  { name: "placeholder", text: (value: string) => value },
  { name: "caption", text: (value: string) => value },
  { name: "source", text: quoteSource },
] as const;

// Only quoted values are read: a value in braces is code, not shown text.
const stringProp = /(?<=^|\s)(\w+)=(?:"([^"]*)"|'([^']*)')/g;

// What a component shows from its props, as paragraphs set apart from the
// text around them, so they never join it.
function shownText(componentProps: string): string {
  const values = new Map(
    Array.from(
      componentProps.matchAll(stringProp),
      ([, name, doubleQuoted, singleQuoted]) => [
        name,
        doubleQuoted ?? singleQuoted,
      ],
    ),
  );
  return shownProps
    .flatMap(({ name, text }) => {
      const value = values.get(name);
      return value === undefined ? [] : [text(value)];
    })
    .map((text) => `\n\n${text}\n\n`)
    .join("");
}

// The tags around a component with content (<Note>…</Note>), whose content
// stays. Inline code is set apart first, so a tag written in it stays.
const componentTag = /<\/?[A-Z][^>]*>/g;

// Shiki's notation (`// [!code highlight]`) is for the page only.
const codeNotation = /\s*\[!code [^\]]+\]/;

function stripNotation(block: string): string {
  return block
    .split("\n")
    .map((line) =>
      codeNotation.test(line)
        ? line.replace(codeNotation, "").replace(/\s*(?:\/\/|#)\s*$/, "")
        : line,
    )
    .join("\n");
}

// Each match of a global pattern, replaced with what it gives.
function replaceMatches(
  text: string,
  pattern: RegExp,
  replacement: (match: RegExpExecArray) => string,
): string {
  const matches = Array.from(text.matchAll(pattern));
  const end = matches.reduce(
    (position, match) => ({
      result: `${position.result}${text.slice(position.index, match.index)}${replacement(match)}`,
      index: match.index + match[0].length,
    }),
    { result: "", index: 0 },
  );
  return `${end.result}${text.slice(end.index)}`;
}

// Splitting on a capturing pattern puts what it matched at the odd
// positions.
function split(text: string, pattern: RegExp): string[] {
  return text.split(new RegExp(pattern.source, "gm"));
}

function proseParts(prose: string): Part[] {
  const withoutMdx = replaceMatches(
    replaceMatches(
      prose.replace(mdxComment, ""),
      selfClosingComponent,
      (match) => shownText(match.groups?.["props"] ?? ""),
    ),
    blockComponent,
    (match) =>
      `${match.groups?.["content"] ?? ""}${shownText(match.groups?.["props"] ?? "")}`,
  );
  // Inline code never spans lines, so no run of blank lines crosses it.
  return split(withoutMdx, inlineCode).map((text, index) =>
    index % 2 === 1
      ? { code: true, text }
      : {
          code: false,
          text: text.replace(componentTag, "").replace(/\n{3,}/g, "\n\n"),
        },
  );
}

// The post split into prose and code, in order.
export function readerParts(source: string): Part[] {
  return split(source, fence).flatMap((text, index) =>
    index % 2 === 1
      ? [{ code: true, text: stripNotation(text) }]
      : proseParts(text),
  );
}
