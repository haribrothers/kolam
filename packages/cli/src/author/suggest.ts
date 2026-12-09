import { hexToOklch } from "@kolamui/color";
import type { AnyRawValue } from "@kolamui/registry";
import { tokens } from "@kolamui/tokens";

/** Colours further than this from every token (in OKLab) have no close token. */
const CLOSE_COLOUR = 0.06;

type Lab = [number, number, number];

function toLab(hex: string): Lab {
  const { l, c, h } = hexToOklch(hex);
  const radians = (h * Math.PI) / 180;
  return [l, c * Math.cos(radians), c * Math.sin(radians)];
}

function normalHex(text: string): string | undefined {
  const digits = text.replace(/^#/, "");
  if (/^[0-9a-f]{3,4}$/i.test(digits)) {
    return `#${[...digits.slice(0, 3)].map((d) => d + d).join("")}`;
  }
  if (/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(digits)) return `#${digits.slice(0, 6)}`;
  return undefined;
}

const colourTokens = tokens.color.tokens
  .filter((token) => /^#[0-9a-f]{6}$/i.test(token.value.light))
  .map((token) => ({ name: token.name, lab: toLab(token.value.light) }));
const tokenNames = new Set(tokens.color.tokens.map((token) => token.name));

/** `success-text` → `success`: the family a person picks a token from. */
function family(name: string): string {
  const base = name.replace(/-(?:text|subtle|foreground|hover|pressed|active|strong|muted)$/, "");
  return tokenNames.has(base) ? base : name;
}

/** The colour token nearest to a hex value by ΔE (OKLab distance), if one is close. */
export function nearestColourToken(hex: string): string | undefined {
  const value = normalHex(hex);
  if (!value) return undefined;
  const target = toLab(value);
  let best: { name: string; distance: number } | undefined;
  for (const token of colourTokens) {
    const distance = Math.hypot(
      target[0] - token.lab[0],
      target[1] - token.lab[1],
      target[2] - token.lab[2],
    );
    if (!best || distance < best.distance) best = { name: token.name, distance };
  }
  return best && best.distance < CLOSE_COLOUR ? family(best.name) : undefined;
}

const px = (value: string) => Number.parseFloat(value);
const sizeTokens = (tokens as unknown as { size: { tokens: { name: string; value: string }[] } })
  .size.tokens;
const durationTokens = (
  tokens as unknown as { motion: { duration: { name: string; value: string }[] } }
).motion.duration
  .map((token) => ({ name: token.name, ms: px(token.value) }))
  .sort((a, b) => a.ms - b.ms);

/**
 * The duration token for a written duration: the longest token that isn't longer than it, so
 * a suggestion never makes motion slower than the author wrote.
 */
export function durationToken(ms: number): string | undefined {
  const candidates = durationTokens.filter((token) => token.ms > 0 && token.ms <= ms);
  return (candidates[candidates.length - 1] ?? durationTokens.find((t) => t.ms > 0))?.name;
}

/** The duration token nearest to a written duration, shorter or longer; the shorter one on a tie. */
export function nearestDurationToken(ms: number): string | undefined {
  let best: { name: string; distance: number } | undefined;
  for (const token of durationTokens) {
    if (token.ms <= 0) continue;
    const distance = Math.abs(token.ms - ms);
    if (!best || distance < best.distance) best = { name: token.name, distance };
  }
  return best?.name;
}

/** A Tailwind class (`border-2`, `shadow-md`), not a CSS declaration (`border-width: 2px`). */
const isClass = (text: string) => !/^[a-zA-Z-]+\s*:/.test(text);

/** The width a raw border value sets: `2px` for `border-2`, `border-[3px]` or `border-width: 3px`. */
function borderWidth(text: string): string {
  const [, amount = "1", unit = "px"] =
    /(?:\[(?:length:)?|:)\s*["'`]?\s*([\d.]+)(px|rem|em)?/.exec(text) ??
    /-([\d.]+)$/.exec(text) ??
    [];
  return `${amount}${unit}`;
}

/**
 * What to write instead of a raw border width, shadow or backdrop filter: the look token to read,
 * with the written value as its fallback, so nothing changes until a look sets the token.
 */
function surfaceAdvice(value: AnyRawValue, item: string): string {
  if (value.kind === "border") {
    const width = borderWidth(value.text);
    if (!isClass(value.text)) {
      return `Use var(--border-width-control, ${width}) on a control or var(--border-width-surface, ${width}) on a surface.`;
    }
    const utility = /^(border(?:-[xytrblse])?)-/.exec(value.text)?.[1] ?? "border";
    return `Use ${utility}-[length:var(--border-width-control,${width})] on a control or ${utility}-[length:var(--border-width-surface,${width})] on a surface.`;
  }
  if (value.kind === "shadow") {
    const token = `--${item}-shadow`;
    const written = /^(?:inset-|drop-)?shadow-\[(?:shadow:)?(.*)\]$/.exec(value.text)?.[1];
    if (written !== undefined) {
      return `Use shadow-[shadow:var(${token},${written})] so a look can change it.`;
    }
    if (isClass(value.text)) {
      return `Use shadow-[shadow:var(${token},var(--shadow-overlay))] so a look can change it.`;
    }
    const css = value.text.replace(/^[a-zA-Z-]+\s*:\s*["'`]?/, "").trim();
    return `Use box-shadow: var(${token}, ${css}) so a look can change it.`;
  }
  return isClass(value.text)
    ? "Use backdrop-filter-[var(--overlay-filter,none)] on an overlay or backdrop-filter-[var(--card-filter,none)] on a card; a look sets the blur."
    : "Use backdrop-filter: var(--overlay-filter, none) on an overlay or var(--card-filter, none) on a card; a look sets the blur.";
}

/**
 * What to write instead of a raw value: "Use the success token.", "Use h-control-md." … A raw
 * shadow names a token after the item, such as `--pricing-card-shadow`.
 */
export function tokenAdvice(value: AnyRawValue, line: string, item = "component"): string {
  if (value.kind === "border" || value.kind === "shadow" || value.kind === "filter") {
    return surfaceAdvice(value, item);
  }
  if (value.kind === "colour") {
    const token = value.text.startsWith("#") ? nearestColourToken(value.text) : undefined;
    if (!token) return "Add a token to your theme.";
    const before = line.slice(0, Math.max(0, value.column - 1));
    const utility = /([a-z]+(?:-[a-z]+)*)-\[$/.exec(before)?.[1];
    return utility ? `Use ${utility}-${token}.` : `Use the ${token} token.`;
  }
  if (value.kind === "size") {
    const [, utility = "h", amount = "0"] = /^([a-z-]+?)-\[\s*([\d.]+)px/.exec(value.text) ?? [];
    const token = sizeTokens.find((t) => Math.abs(px(t.value) - px(amount)) < 0.5);
    return token ? `Use ${utility}-${token.name}.` : "Add a token to your theme.";
  }
  if (value.kind === "duration") {
    const amount = /([\d.]+)\s*(m?s)/.exec(value.text) ?? /-(\d+)$/.exec(value.text);
    if (!amount) return "Use a duration token, such as duration-fast.";
    const ms = amount[2] === "s" ? px(amount[1] as string) * 1000 : px(amount[1] as string);
    const token = durationToken(ms);
    return token ? `Use ${token}.` : "Add a token to your theme.";
  }
  return "Use a radius token, such as rounded-control.";
}
