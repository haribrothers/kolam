import type { ColorToken, ModeValues, Tokens } from "./types";

export type ColorMode = keyof ModeValues;
export const colorModes: ColorMode[] = ["light", "dark", "contrast"];

/** The colour a token shows in a mode. High contrast keeps the light value where it has none. */
export function colorIn(token: ColorToken, mode: ColorMode): string {
  if (mode === "contrast") return token.value.contrast ?? token.value.light;
  return token.value[mode];
}

function channel(value: number): number {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of an opaque `#RRGGBB` colour, or `null` for anything else. */
export function luminance(hex: string): number | null {
  const match = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!match) return null;
  const [r, g, b] = match.slice(1).map((part) => channel(Number.parseInt(part, 16))) as [
    number,
    number,
    number,
  ];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio of two opaque colours, or `null` when either is not `#RRGGBB`. */
export function contrastRatio(a: string, b: string): number | null {
  const la = luminance(a);
  const lb = luminance(b);
  if (la === null || lb === null) return null;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Ratios are shown rounded down to one decimal, so a stated 4.5:1 is never really 4.49:1. */
export function roundDown(ratio: number): number {
  return Math.floor(ratio * 10) / 10;
}

export interface ContrastProblem {
  token: string;
  message: string;
}

/**
 * Measures every colour token that has a `check` against each of its grounds, in every mode that
 * has a minimum (text 4.5:1, 7:1 in high contrast; icons and focus rings 3:1).
 */
export function checkContrast(tokens: Tokens): ContrastProblem[] {
  const byName = new Map(tokens.color.tokens.map((t) => [t.name, t]));
  const problems: ContrastProblem[] = [];
  for (const token of tokens.color.tokens) {
    if (!token.check) continue;
    for (const [mode, min] of Object.entries(token.check.min) as [ColorMode, number][]) {
      for (const groundName of token.check.grounds) {
        const ground = byName.get(groundName);
        if (!ground) {
          problems.push({
            token: token.name,
            message: `checks against unknown token "${groundName}"`,
          });
          continue;
        }
        const ratio = contrastRatio(colorIn(token, mode), colorIn(ground, mode));
        if (ratio === null) {
          problems.push({
            token: token.name,
            message: `can't be measured on ${groundName} in ${mode}: both colours must be opaque hex`,
          });
        } else if (ratio < min) {
          problems.push({
            token: token.name,
            message: `${roundDown(ratio)}:1 on ${groundName} in ${mode}, below ${min}:1`,
          });
        }
      }
    }
  }
  return problems;
}

const statedRatio = /(\d+\.\d):1/g;
const defaultGrounds = ["background", "surface", "muted"];

/**
 * Every contrast ratio written in a usage note (such as "5.7:1") must be a real ratio of the token
 * against a ground the note or its check names, in some mode, rounded down to one decimal. Ratios
 * are computed, never typed by hand, so a stale or mistyped number fails.
 */
export function checkStatedRatios(tokens: Tokens): ContrastProblem[] {
  const names = tokens.color.tokens.map((t) => t.name).sort((a, b) => b.length - a.length);
  const byName = new Map(tokens.color.tokens.map((t) => [t.name, t]));
  const problems: ContrastProblem[] = [];
  for (const token of tokens.color.tokens) {
    const stated = [...token.usage.matchAll(statedRatio)].map((m) => Number(m[1]));
    if (stated.length === 0) continue;
    const grounds = new Set([...(token.check?.grounds ?? []), ...defaultGrounds]);
    for (const name of names) {
      if (name !== token.name && mentions(token.usage, name)) grounds.add(name);
    }
    const literal: string[] = [];
    if (/\bwhite\b/.test(token.usage)) literal.push("#FFFFFF");
    if (/\bblack\b/.test(token.usage)) literal.push("#000000");
    const possible = new Set<number>();
    for (const mode of colorModes) {
      const color = colorIn(token, mode);
      const against = [
        ...[...grounds].flatMap((g) => {
          const ground = byName.get(g);
          return ground ? [colorIn(ground, mode)] : [];
        }),
        ...literal,
      ];
      for (const other of against) {
        const ratio = contrastRatio(color, other);
        if (ratio !== null) possible.add(roundDown(ratio));
      }
    }
    for (const ratio of stated) {
      if (!possible.has(ratio)) {
        problems.push({
          token: token.name,
          message: `usage note states ${ratio}:1, which is not its contrast on any ground it names`,
        });
      }
    }
  }
  return problems;
}

function mentions(text: string, name: string): boolean {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![\\w-])${escaped}(?![\\w-])`).test(text);
}
