import { builtInMotionPresets, type MotionPresetReduced } from "@kolamui/schema";

// A project's own motion preset is two files in `<aliases.lib>/motion/`: `<name>.css` (keyframes, a
// `[data-motion="<name>"]` rule on the motion tokens and its reduced-motion form) and `<name>.ts`
// (`defineMotionPreset()` and the type that adds the name to `preset`). `kolam motion new` writes
// them from the templates here, a `motion-preset` registry item ships them, and `kolam check`
// holds every preset to the rules below.

/** The folder inside `aliases.lib` a project's presets live in. */
export const motionPresetFolder = "motion";

const PRESET_NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
/** Words CSS reads as something else where a keyframes name goes. */
const CSS_KEYWORDS = new Set(["none", "initial", "inherit", "unset", "revert", "default"]);

/** True for a name `@kolamui/motion` has built in. */
export function isBuiltInMotionPreset(name: string): boolean {
  return (builtInMotionPresets as readonly string[]).includes(name);
}

/**
 * Why a name can't be a custom preset's, or undefined when it can: it is also the name of the
 * keyframes, so it starts with a letter and isn't a word CSS keeps for itself.
 */
export function motionPresetNameProblem(name: string): string | undefined {
  if (!PRESET_NAME.test(name)) {
    return `${name} isn't a preset name. Use lowercase letters, digits and single hyphens, starting with a letter, such as drop-in.`;
  }
  if (CSS_KEYWORDS.has(name)) return `${name} means something else in CSS. Pick another name.`;
  if (isBuiltInMotionPreset(name)) return `${name} is a built-in preset. Pick another name.`;
  return undefined;
}

const everywhere = (name: string) =>
  `:is([data-motion="${name}"], [data-motion-list="${name}"] > *)`;

function reducedDeclarations(reduced: MotionPresetReduced, indent: string): string {
  return reduced === "fade"
    ? [
        `${indent}animation-name: k-fade;`,
        `${indent}animation-duration: var(--duration-fast);`,
        `${indent}animation-timing-function: var(--ease-enter);`,
      ].join("\n")
    : `${indent}animation-name: none;`;
}

/**
 * A preset's CSS as `kolam motion new` writes it: keyframes to edit, the rule that plays them with
 * the scheme's `--duration-base` and `--ease-enter` (or the wrapper's `duration` and `ease`), and
 * the reduced-motion form, which follows `MotionConfig` the way the built-in presets do.
 */
export function motionPresetCss(name: string, reduced: MotionPresetReduced = "fade"): string {
  const selector = everywhere(name);
  const form = reduced === "fade" ? "a short fade instead of the movement" : "nothing plays";
  return `/*
 * ${name}: a motion preset of your own. <Motion preset="${name}"> plays it.
 * Shape the movement in the keyframes. Keep the tokens, so it follows the motion scheme.
 */
@keyframes ${name} {
  from {
    opacity: 0;
    translate: 0 calc(var(--space-4) * -1);
  }
}

${selector} {
  animation-name: ${name};
  animation-duration: var(--k-motion-duration, var(--duration-base));
  animation-timing-function: var(--k-motion-ease, var(--ease-enter));
}

/* Reduced motion: ${form}. */
@media (prefers-reduced-motion: reduce) {
  ${selector}:not(
    :where([data-reduced-motion="never"], [data-reduced-motion="never"] *)
  ) {
${reducedDeclarations(reduced, "    ")}
  }
}

/* The same inside <MotionConfig reducedMotion="always">. */
${selector}:where(
  [data-reduced-motion="always"],
  [data-reduced-motion="always"] *
) {
${reducedDeclarations(reduced, "  ")}
}
`;
}

/** A preset's type file as `kolam motion new` writes it: its definition and the name's type. */
export function motionPresetModule(name: string, reduced: MotionPresetReduced = "fade"): string {
  return `import { defineMotionPreset } from "@kolamui/motion";

/**
 * ${name}: its movement is in ${name}.css. \`reduced\` is what it plays with reduced motion:
 * "fade" (a short fade) or "none".
 */
export default defineMotionPreset({
  name: "${name}",
  reduced: "${reduced}",
});

// Adds the name to the presets <Motion preset="…"> accepts.
declare module "@kolamui/motion" {
  interface CustomMotionPresets {
    "${name}": true;
  }
}
`;
}

/** The two files of a new preset, by file name. */
export function motionPresetFiles(
  name: string,
  reduced: MotionPresetReduced = "fade",
): { css: { name: string; content: string }; module: { name: string; content: string } } {
  return {
    css: { name: `${name}.css`, content: motionPresetCss(name, reduced) },
    module: { name: `${name}.ts`, content: motionPresetModule(name, reduced) },
  };
}

/** One file of a preset as it is on disk or in a registry item. */
export interface MotionPresetFile {
  /** The path a message names, such as `src/lib/motion/drop-in.css`. */
  readonly file: string;
  readonly content: string;
}

/** A hard-coded duration in a preset's CSS, where a duration token belongs. */
export interface MotionPresetDuration {
  readonly preset: string;
  readonly file: string;
  readonly line: number;
  /** As written, such as `300ms` or `0.3s`. */
  readonly text: string;
  readonly ms: number;
}

export interface MotionPresetReport {
  /** The preset's name: the one `defineMotionPreset` gives, or else the file's. */
  readonly name: string;
  /** Problems that fail a check. */
  readonly errors: string[];
  /** Raw durations: a warning, with the nearest token named by the caller. */
  readonly durations: MotionPresetDuration[];
}

/** Blanks out comments, keeping every line where it was. */
export function withoutComments(source: string, lineComments: boolean): string {
  const blocks = source.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, " "));
  if (!lineComments) return blocks;
  return blocks.replace(
    /(^|[^:"'`])\/\/[^\n]*/g,
    (match, before: string) => before + " ".repeat(match.length - before.length),
  );
}

/**
 * The object literal written in each call of a `define…({…})` function, braces included:
 * `defineMotionPreset` unless another is named.
 */
export function definitions(source: string, define = "defineMotionPreset"): string[] {
  const text = withoutComments(source, true);
  const found: string[] = [];
  for (const call of text.matchAll(new RegExp(`\\b${define}\\s*(?:<[^>]*>)?\\s*\\(\\s*\\{`, "g"))) {
    const open = (call.index ?? 0) + call[0].length - 1;
    let depth = 0;
    for (let at = open; at < text.length; at++) {
      if (text[at] === "{") depth++;
      if (text[at] === "}" && --depth === 0) {
        found.push(text.slice(open, at + 1));
        break;
      }
    }
  }
  return found;
}

/** A top-level key of an object literal: whether it is there, and its value when that is text. */
export function property(literal: string, key: string): { present: boolean; value?: string } {
  // Nested objects (a spring preset's `from`) are blanked, so only the preset's own keys are read.
  let depth = 0;
  let top = "";
  for (const char of literal) {
    if (char === "{") depth++;
    top += depth === 1 ? char : " ";
    if (char === "}") depth--;
  }
  // Text is blanked too, so a value that spells a key isn't taken for one.
  const blank = top.replace(
    /(["'`])(?:\\.|(?!\1)[^\\])*\1/g,
    (text) => `${text[0]}${" ".repeat(text.length - 2)}${text[0]}`,
  );
  const bare = new RegExp(`(?:^|[{,\\s])${key}\\s*([:,}])`).exec(blank);
  const quoted = bare ? null : new RegExp(`["']${key}["']\\s*:`).exec(top);
  const found = bare ?? quoted;
  if (!found) return { present: false };
  // A shorthand key (`{ name, reduced }`) is there, with a value this can't read.
  if (bare && bare[1] !== ":") return { present: true };
  const value = /^\s*(["'`])(.*?)\1/.exec(top.slice(found.index + found[0].length));
  return value ? { present: true, value: value[2] as string } : { present: true };
}

const REDUCED_BLOCK = /@media[^{;]*\(\s*prefers-reduced-motion\s*(?::\s*reduce\s*)?\)/;
const RAW_DURATION = /(?<![\w.#-])(\d*\.?\d+)(ms|s)\b/g;

/** Raw durations in a preset's CSS; zero is no duration at all, so it passes. */
function rawDurations(preset: string, css: MotionPresetFile): MotionPresetDuration[] {
  const found: MotionPresetDuration[] = [];
  withoutComments(css.content, false)
    .split("\n")
    .forEach((text, index) => {
      for (const match of text.matchAll(RAW_DURATION)) {
        const amount = Number.parseFloat(match[1] as string);
        const ms = match[2] === "s" ? amount * 1000 : amount;
        if (ms === 0) continue;
        found.push({ preset, file: css.file, line: index + 1, text: match[0], ms });
      }
    });
  return found;
}

export interface MotionPresetInput {
  /** The name the files are saved under (`drop-in` for `drop-in.css` and `drop-in.ts`). */
  readonly name: string;
  readonly css?: MotionPresetFile;
  readonly module?: MotionPresetFile;
  /**
   * For a registry item: its `reduced` field, or null when the item has none. Left out for a
   * project's own preset, which has no such field.
   */
  readonly declared?: MotionPresetReduced | null;
}

/** The exact line a preset without a reduced-motion form is refused with. */
export const noReducedForm = (name: string) => `Preset ${name} has no reduced-motion form.`;

/**
 * Checks one preset: it declares a reduced-motion form (a reduced-motion block in its CSS and
 * `reduced` in `defineMotionPreset`), doesn't take a built-in preset's name, and uses duration
 * tokens. A spring preset has no CSS, so only its definition is read.
 */
export function checkMotionPreset(input: MotionPresetInput): MotionPresetReport {
  const errors: string[] = [];
  const defined = input.module ? definitions(input.module.content) : [];
  const own =
    defined.find((literal) => property(literal, "name").value === input.name) ?? defined[0];
  const name = (own && property(own, "name").value) || input.name;

  const clash = isBuiltInMotionPreset(name) ? (input.module ?? input.css) : undefined;
  if (clash) {
    errors.push(
      `Preset ${name} has the name of a built-in preset (${clash.file}). Give it another name.`,
    );
  }

  const missing =
    input.declared === null ||
    (input.css !== undefined && !REDUCED_BLOCK.test(withoutComments(input.css.content, false))) ||
    (input.module !== undefined && (!own || !property(own, "reduced").present));
  if (missing) errors.push(noReducedForm(name));

  return {
    name,
    errors,
    durations: input.css ? rawDurations(name, input.css) : [],
  };
}
