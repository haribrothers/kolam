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

export interface ComponentMomentRow extends MotionMomentRow {
  /** The components that read it, by title, each with a page. */
  components: { name: string; title: string }[];
}

/** Each motion moment with the components whose docs say they read it. */
export function componentMomentRows(
  tokens: Tokens,
  pages: readonly { name: string; title: string; moments?: readonly { tokens: string[] }[] }[],
): ComponentMomentRow[] {
  return motionMomentRows(tokens).map((row) => ({
    ...row,
    components: pages
      .filter((page) => page.moments?.some((moment) => moment.tokens.includes(row.token)))
      .map(({ name, title }) => ({ name, title })),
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

/** The part of `kolamui/reference.json` the "Make your own preset" section reads. */
export interface MotionPresetReference {
  /** The command that scaffolds the example preset. */
  command: string;
  name: string;
  /** The two files the command writes, exactly as it writes them. */
  files: { name: string; content: string }[];
  /** What `kolam check` says about a preset with no reduced form and a raw duration. */
  check: { command: string; preset: string; errors: string[]; warnings: string[] };
}

export interface OwnPresetSample {
  /** The file's path in the app, shown as the block's title. */
  title?: string;
  code: string;
  language: string;
}

export interface OwnPresetModel {
  name: string;
  create: OwnPresetSample;
  css: OwnPresetSample;
  module: OwnPresetSample;
  use: OwnPresetSample;
  spring: OwnPresetSample;
  check: OwnPresetSample;
}

/** A spring preset: the options alone, with no CSS file. */
export const springPresetExample = `defineMotionPreset({
  name: "wobble",
  spring: "bouncy",
  from: { scale: 0.9 },
  reduced: "fade",
});`;

/**
 * The code samples of "Make your own preset". The files are the ones `kolam motion new` writes
 * and the check lines are the CLI's own, so the page can't drift from the command.
 */
export function ownPresetModel(reference: MotionPresetReference): OwnPresetModel {
  const file = (extension: string) => {
    const found = reference.files.find((entry) => entry.name.endsWith(extension));
    if (!found) throw new Error(`kolam motion new writes no ${extension} file.`);
    return { title: `lib/motion/${found.name}`, code: found.content.trimEnd() };
  };
  const { name, check } = reference;
  return {
    name,
    create: { code: reference.command, language: "bash" },
    css: { ...file(".css"), language: "css" },
    module: { ...file(".ts"), language: "ts" },
    use: {
      code: `import "@/lib/motion/${name}"\n\n<Motion preset="${name}">\n  <Toast />\n</Motion>`,
      language: "tsx",
    },
    spring: { code: springPresetExample, language: "ts" },
    check: {
      code: [
        `$ ${check.command}`,
        ...check.errors.map((line) => `✖ ${line}`),
        ...check.warnings.map((line) => `! ${line}`),
      ].join("\n"),
      language: "bash",
    },
  };
}
