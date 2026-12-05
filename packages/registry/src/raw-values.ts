/** A hard-coded value found in source where a token belongs. */
export interface RawValue {
  line: number;
  column: number;
  kind: "colour" | "radius" | "duration";
  text: string;
}

/** A fixed px height or size, reported only when asked for. */
export interface RawSize extends Omit<RawValue, "kind"> {
  kind: "size";
}

export type AnyRawValue = RawValue | RawSize;

const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose";
const colorUtilities =
  "bg|text|border|border-[trblxyse]|ring|ring-offset|fill|stroke|from|via|to|outline|decoration|divide|placeholder|caret|accent|shadow";

const rules: { kind: AnyRawValue["kind"]; pattern: RegExp }[] = [
  {
    kind: "colour",
    pattern: /(?<![\w&/-])#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})(?![\w-])/gi,
  },
  { kind: "colour", pattern: /\b(?:rgba?|hsla?|hwb|oklch|oklab|lch|lab|color)\(/gi },
  {
    kind: "colour",
    pattern: new RegExp(`\\b(?:${colorUtilities})-(?:(?:${palette})-\\d{2,3}|white|black)\\b`, "g"),
  },
  { kind: "radius", pattern: /\brounded(?:-[a-z]{1,2})?-\[\s*-?\d+(?:\.\d+)?px\s*\]/g },
  { kind: "radius", pattern: /\bborder(?:-[a-z]+)*-?radius\s*:\s*["'`]?\s*-?\d+(?:\.\d+)?px/gi },
  { kind: "radius", pattern: /\bborder(?:Top|Bottom)?(?:Left|Right)?Radius\s*:\s*["'`]?\d/g },
  { kind: "duration", pattern: /\b(?:duration|delay)-\d+\b/g },
  { kind: "duration", pattern: /\b(?:duration|delay)-\[[^\]]*m?s\]/g },
  { kind: "duration", pattern: /(?<![\w-])\d+(?:\.\d+)?ms\b/g },
];

/** Fixed px heights and sizes, such as h-[38px]; a control or size token belongs there. */
const sizeRule: { kind: AnyRawValue["kind"]; pattern: RegExp } = {
  kind: "size",
  pattern: /\b(?:h|min-h|max-h|size)-\[\s*\d+(?:\.\d+)?px\s*\]/g,
};

export interface RawValueOptions {
  /** Also report fixed px heights and sizes (`h-[38px]`). */
  readonly sizes?: boolean;
}

/** Blanks out comments, keeping every line and column where it was. */
function withoutComments(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "))
    .replace(
      /(^|[^:"'`])\/\/[^\n]*/g,
      (match, before: string) => before + " ".repeat(match.length - before.length),
    );
}

/**
 * Finds raw colours (hex, colour functions, Tailwind palette classes), px corner radii and ms
 * durations in component source. Components use tokens for all three, so each finding is a bug.
 */
export function findRawValues(source: string): RawValue[];
export function findRawValues(source: string, options: RawValueOptions): AnyRawValue[];
export function findRawValues(source: string, options: RawValueOptions = {}): AnyRawValue[] {
  const lines = withoutComments(source).split("\n");
  const found: AnyRawValue[] = [];
  const active = options.sizes ? [...rules, sizeRule] : rules;
  lines.forEach((text, index) => {
    for (const { kind, pattern } of active) {
      for (const match of text.matchAll(pattern)) {
        found.push({ line: index + 1, column: (match.index ?? 0) + 1, kind, text: match[0] });
      }
    }
  });
  found.sort((a, b) => a.line - b.line || a.column - b.column || b.text.length - a.text.length);
  // A match inside a longer one on the same line (250ms in duration-[250ms]) is the same finding.
  return found.filter(
    (f, i) =>
      !found.some(
        (other, j) =>
          j !== i &&
          other.line === f.line &&
          other.column <= f.column &&
          other.column + other.text.length >= f.column + f.text.length &&
          other.text.length > f.text.length,
      ),
  );
}
