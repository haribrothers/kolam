/** An sRGB colour with channels from 0 to 1, as Figma stores it. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const round = (n: number) => Math.round(n * 10000) / 10000;

/** Parses `#RRGGBB`, `#RRGGBBAA` and `rgba(r,g,b,a)` / `rgb(r,g,b)`; `null` for anything else. */
export function parseColor(value: string): Rgba | null {
  const hex = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(value.trim());
  if (hex) {
    const n = (i: number) => Number.parseInt((hex[1] as string).slice(i, i + 2), 16) / 255;
    const a = hex[2] ? Number.parseInt(hex[2], 16) / 255 : 1;
    return { r: round(n(0)), g: round(n(2)), b: round(n(4)), a: round(a) };
  }
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(
    value.trim(),
  );
  if (rgb) {
    const [, r, g, b, a] = rgb;
    return {
      r: round(Number(r) / 255),
      g: round(Number(g) / 255),
      b: round(Number(b) / 255),
      a: a === undefined ? 1 : round(Number(a)),
    };
  }
  return null;
}

/** Splits a CSS list on top-level commas, leaving commas inside parentheses alone. */
export function splitTopLevel(value: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = "";
  for (const char of value) {
    if (char === "(") depth++;
    if (char === ")") depth--;
    if (char === "," && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}
