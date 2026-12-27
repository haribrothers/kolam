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

/**
 * A border width, box-shadow or backdrop-filter written as a value instead of read from a token,
 * reported only when asked for. Components read these from component and look tokens, so a look
 * restyles them without editing the file.
 */
export interface RawSurface extends Omit<RawValue, "kind"> {
  kind: "border" | "shadow" | "filter";
}

export type AnyRawValue = RawValue | RawSize | RawSurface;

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
  // Seconds, where an animation or transition is written: `animation: turn 3s`, `[animation:turn_3s]`.
  {
    kind: "duration",
    pattern:
      /(?<=\b(?:animation|transition)(?:-?(?:duration|delay))?["']?\s*:[^;}\n]{0,160}?)(?<![a-z\d.-])(?!0*\.?0*s)\d*\.?\d+s(?![a-z\d])/gi,
  },
];

/** Fixed px heights and sizes, such as h-[38px]; a control or size token belongs there. */
const sizeRule: { kind: AnyRawValue["kind"]; pattern: RegExp } = {
  kind: "size",
  pattern: /\b(?:h|min-h|max-h|size)-\[\s*\d+(?:\.\d+)?px\s*\]/g,
};

/** A width above zero: `2`, `1.5`, `.5`. */
const width = String.raw`(?:[1-9][\d.]*|0?\.\d*[1-9]\d*)`;
const side = "(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?";
const jsSide = "(?:Top|Right|Bottom|Left|Inline|Block)?(?:Start|End)?";
/** Values that set no shadow or filter of their own. */
const keyword = String.raw`(?:var\(|none\b|initial\b|inherit\b|unset\b|revert)`;
const filters = "blur|brightness|contrast|grayscale|hue-rotate|invert|opacity|saturate|sepia";

/**
 * Border widths, shadows and backdrop filters written as values: Tailwind classes (`border-2`,
 * `shadow-md`, `shadow-[0_1px_2px_…]`, `backdrop-blur-sm`), arbitrary values that don't start with
 * `var(`, and the same CSS properties in stylesheets and style objects. `border` and `border-b`
 * (the 1 px default), zero widths, `shadow-none` and the theme's shadow tokens are fine.
 */
const surfaceRules: { kind: AnyRawValue["kind"]; pattern: RegExp }[] = [
  {
    kind: "border",
    pattern: new RegExp(String.raw`(?<![\w-])border(?:-[xytrblse])?-${width}(?![\w.-])`, "g"),
  },
  {
    kind: "border",
    pattern: new RegExp(
      String.raw`(?<![\w-])border(?:-[xytrblse])?-\[(?:length:)?\s*${width}(?:px|rem|em)?\s*\]`,
      "g",
    ),
  },
  { kind: "border", pattern: new RegExp(String.raw`\bborder${side}-width\s*:\s*${width}`, "gi") },
  {
    kind: "border",
    pattern: new RegExp(String.raw`\bborder${side}\s*:\s*${width}(?:px|rem|em)`, "gi"),
  },
  {
    kind: "border",
    pattern: new RegExp(String.raw`\bborder${jsSide}Width\s*:\s*["'\`]?\s*${width}`, "g"),
  },
  {
    kind: "shadow",
    pattern: /(?<![\w-])(?:inset-|drop-)?shadow-(?:2xs|xs|sm|md|lg|xl|2xl)(?![\w-])/g,
  },
  {
    kind: "shadow",
    pattern: /(?<![\w-])(?:inset-|drop-)?shadow-\[(?!(?:shadow:)?var\(|color:)[^\]]*\]/g,
  },
  {
    kind: "shadow",
    pattern: new RegExp(String.raw`\bbox-shadow\s*:\s*(?!\s|${keyword})[^;\]"'\`]+`, "gi"),
  },
  {
    kind: "shadow",
    pattern: new RegExp(String.raw`\bboxShadow\s*:\s*["'\`](?!${keyword})[^"'\`]*`, "g"),
  },
  {
    kind: "filter",
    pattern: new RegExp(
      String.raw`(?<![\w-])backdrop-(?:${filters})(?:-[\w.]+|-\[[^\]]*\])?(?![\w-])`,
      "g",
    ),
  },
  { kind: "filter", pattern: /(?<![\w-])backdrop-filter-\[(?!var\()[^\]]*\]/g },
  {
    kind: "filter",
    pattern: new RegExp(String.raw`\bbackdrop-filter\s*:\s*(?!\s|${keyword})[^;\]"'\`]+`, "gi"),
  },
  {
    kind: "filter",
    pattern: new RegExp(String.raw`\bbackdropFilter\s*:\s*["'\`](?!${keyword})[^"'\`]*`, "g"),
  },
];

export interface RawValueOptions {
  /** Also report fixed px heights and sizes (`h-[38px]`). */
  readonly sizes?: boolean;
  /** Also report raw border widths, box-shadows and backdrop filters (component styles). */
  readonly surfaces?: boolean;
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
 * durations in component source, and when asked, fixed sizes and raw border widths, shadows and
 * backdrop filters. Components use tokens for all of them, so each finding is a bug.
 */
export function findRawValues(source: string): RawValue[];
export function findRawValues(source: string, options: RawValueOptions): AnyRawValue[];
export function findRawValues(source: string, options: RawValueOptions = {}): AnyRawValue[] {
  const lines = withoutComments(source).split("\n");
  const found: AnyRawValue[] = [];
  const active = [
    ...rules,
    ...(options.sizes ? [sizeRule] : []),
    ...(options.surfaces ? surfaceRules : []),
  ];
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
