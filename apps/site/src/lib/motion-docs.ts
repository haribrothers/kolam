import type { Tokens } from "@kolamui/tokens";
import { tokenReference } from "./token-reference";

/**
 * Where "See all presets →" goes: the Motion section, home of the preset gallery. Until the
 * gallery is built the link leads there all the same.
 */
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
