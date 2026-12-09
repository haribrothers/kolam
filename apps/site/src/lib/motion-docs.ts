import {
  type MotionScheme,
  motionSchemeDeclarations,
  motionSchemes,
  type Tokens,
} from "@kolamui/tokens";
import { tokenReference } from "./token-reference";

export interface MotionSchemeRow {
  name: MotionScheme;
  /** The first sentence of the scheme's usage. */
  usage: string;
  /** fast, base, slow and slower, in ms. */
  durations: [number, number, number, number];
  /** The scheme's `--ease-enter`. */
  enterEasing: string;
  /** The custom properties that apply the scheme inside one element. */
  declarations: Record<string, string>;
}

const ms = (value: string) => Number.parseFloat(value);

/** Each motion scheme as a row of the Motion schemes table, read from the tokens at build time. */
export function motionSchemeRows(tokens: Tokens): MotionSchemeRow[] {
  return motionSchemes.map((name) => {
    const values = tokens.motion.schemes[name];
    return {
      name,
      usage: values.usage.match(/^.*?\.(?=\s|$)/)?.[0] ?? values.usage,
      durations: [
        ms(values["duration-fast"]),
        ms(values["duration-base"]),
        ms(values["duration-slow"]),
        ms(values["duration-slower"]),
      ],
      enterEasing: values["ease-enter"],
      declarations: motionSchemeDeclarations(tokens, name),
    };
  });
}

/**
 * The caption under the scheme stage: the scheme and how the dialog opens in it, in
 * `--duration-base` with the scheme's enter easing, which expressive emphasizes.
 */
export function schemeStageCaption(row: Pick<MotionSchemeRow, "name" | "durations">) {
  return {
    scheme: `${row.name} · dialog`,
    timing: `${row.durations[1]}ms · ${row.name === "expressive" ? "emphasized enter" : "enter"}`,
  };
}

export interface MotionMomentRow {
  token: string;
  name: string;
  value: string;
  usedBy: string;
}

/** Each motion moment token as a Token, Default and Used by row, read from the tokens. */
export function motionMomentRows(tokens: Tokens): MotionMomentRow[] {
  return tokens.motion.moments.tokens.map((token) => ({
    token: `--${token.name}`,
    name: token.name,
    value: token.value,
    usedBy: token.usage.replace(/\.$/, ""),
  }));
}

/** The example under Motion moments: a project's own moment values, set once on :root. */
export const momentsExample = `/* app/globals.css */
:root {
  --press-scale: 0.97;
  --dialog-enter-scale: 1;
  --dialog-enter-y: 24px;
  --switch-thumb-stretch: 1.2;
}
/* Buttons press to 97%.
   Dialogs rise 24 px, no scale.
   Switch thumbs stretch. */`;

/** Where "See all presets →" goes: the preset gallery. */
export const presetGalleryHref = "/motion";

export interface MotionTokenRow {
  token: string;
  name: string;
  value: string;
  usedBy: string;
}

/** Every motion token as a Token, Value and Used by row, read from the tokens at build time. */
export function motionTokenRows(tokens: Tokens): MotionTokenRow[] {
  return tokenReference(tokens).motion.map((row) => ({
    token: row.token,
    name: row.name,
    value: row.value ?? "",
    usedBy: row.usedFor.replace(/\.$/, ""),
  }));
}

const groupTitles = {
  enter: "Enter",
  exit: "Exit",
  layout: "Layout",
  attention: "Attention",
  kolam: "Kolam",
} as const;

type Group = keyof typeof groupTitles;

/** The built-in presets by group, in the order the package lists them. */
export function motionPresetGroups(
  presets: Readonly<Record<string, { group: Group; depth?: boolean }>>,
): { title: string; presets: { name: string; depth: boolean }[] }[] {
  return (Object.keys(groupTitles) as Group[]).map((group) => ({
    title: groupTitles[group],
    presets: Object.entries(presets)
      .filter(([, info]) => info.group === group)
      .map(([name, info]) => ({ name, depth: Boolean(info.depth) })),
  }));
}
