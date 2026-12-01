// A post's MDX as plain Markdown for readers away from the page (the Copy
// page button and /writing/<post>.md). Code is left as written: only the
// prose around it loses what's for the page.

export type Part = { readonly code: boolean; readonly text: string };

// Fenced code blocks.
const fence = /(^```[\s\S]*?^```$)/m;

// Inline code: one or two backticks, and never across lines.
const inlineCode = /(``[^\n]+?``|`[^`\n]+`)/;

// MDX on lines of its own: comments ({/* … */}) and components that close
// themselves (<EasingDemo … />). Their props may hold backticks, so they go
// before inline code is set apart, and `>` inside braces or quotes.
const mdxLines = [
  /\{\/\*[\s\S]*?\*\/\}/g,
  /^<[A-Z](?:\{[^}]*\}|"[^"]*"|'[^']*'|[^>{"'])*\/>$/gm,
] as const;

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

// Splitting on a capturing pattern puts what it matched at the odd
// positions.
function split(text: string, pattern: RegExp): string[] {
  return text.split(new RegExp(pattern.source, "gm"));
}

function proseParts(prose: string): Part[] {
  const withoutLines = mdxLines.reduce(
    (text, pattern) => text.replace(pattern, ""),
    prose,
  );
  // Inline code never spans lines, so no run of blank lines crosses it.
  return split(withoutLines, inlineCode).map((text, index) =>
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
