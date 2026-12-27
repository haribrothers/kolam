import { definitions, property, withoutComments } from "./motion-preset";

// A component effect is `<name>.ts` in `<aliases.lib>/effects/`, with `<name>.css` beside it when
// it draws something: `defineEffect()` with its reduced-motion form, finding components by their
// `data-slot`. An `effect` registry item ships the files, `kolam add` writes them and imports the
// CSS, and the build and `kolam check` hold every effect to the rules below.

/** The folder inside `aliases.lib` a project's effects live in. */
export const effectFolder = "effects";

/** The name an effect is exported under: `ripple`, and `glassRefraction` for `glass-refraction`. */
export function effectExportName(name: string): string {
  return name.replace(/-([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
}

/** The line `kolam add` prints for an effect: how to turn it on. */
export function passToThemeProvider(name: string): string {
  const effect = effectExportName(name);
  return `Pass ${effect} to ThemeProvider: <ThemeProvider effects={[${effect}]}>.`;
}

/** The exact line an effect without a reduced-motion form is refused with. */
export const noReducedMotionForm = (name: string) => `Effect ${name} has no reduced-motion form.`;

/** The line an effect item that names no `data-slot` is refused with. */
export const noEffectTargets = (name: string) =>
  `Effect ${name} lists no targets. Name the data-slot it finds components by, such as "targets": ["button"].`;

/** One file of an effect as it is on disk or in a registry item. */
export interface EffectFile {
  /** The path a message names, such as `src/lib/effects/ripple.ts`. */
  readonly file: string;
  readonly content: string;
}

export interface EffectInput {
  /** The name the files are saved under (`ripple` for `ripple.ts` and `ripple.css`). */
  readonly name: string;
  readonly module?: EffectFile;
  /**
   * For a registry item: its `reducedMotion` and `targets` fields, each null when the item has
   * none. Left out for a project's own effect, which has no such fields.
   */
  readonly declared?: { reducedMotion: string | null; targets: readonly string[] | null };
}

export interface EffectReport {
  /** The effect's id: the one `defineEffect` gives, or else the file's name. */
  readonly name: string;
  /** Problems that fail a check. */
  readonly errors: string[];
  /** The `data-slot` hooks its code looks for, such as `["button"]`. */
  readonly targets: string[];
}

const SLOT_SELECTOR = /\[\s*data-slot\s*=\s*(?:\\?["'])?([a-z][a-z0-9-]*)(?:\\?["'])?\s*\]/g;
const OWN_SLOT =
  /(?:setAttribute\(\s*["'`]data-slot["'`]\s*,\s*["'`]([a-z][a-z0-9-]*)["'`]|dataset\.slot\s*=\s*["'`]([a-z][a-z0-9-]*)["'`])/g;

/**
 * The `data-slot` hooks an effect's code finds components by: every `[data-slot="…"]` selector it
 * writes, without the slots it gives to elements of its own, such as a ripple's ink.
 */
export function effectTargets(source: string): string[] {
  const text = withoutComments(source, true);
  const own = new Set<string>();
  for (const match of text.matchAll(OWN_SLOT)) own.add((match[1] ?? match[2]) as string);
  const found = new Set<string>();
  for (const match of text.matchAll(SLOT_SELECTOR)) {
    if (!own.has(match[1] as string)) found.add(match[1] as string);
  }
  return [...found];
}

/** True when component source gives an element this `data-slot`, in JSX or in a props object. */
export function hasDataSlot(source: string, slot: string): boolean {
  const name = slot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`["'\`]?data-slot["'\`]?\\s*[:=]\\s*\\{?\\s*["'\`]${name}["'\`]`).test(
    withoutComments(source, true),
  );
}

/**
 * Checks one effect: it declares a reduced-motion form (`reducedMotion` in `defineEffect`, and in
 * the item's fields when it is a registry item), and a registry item names its targets.
 */
export function checkEffect(input: EffectInput): EffectReport {
  const errors: string[] = [];
  const defined = input.module ? definitions(input.module.content, "defineEffect") : [];
  const own = defined.find((literal) => property(literal, "id").value === input.name) ?? defined[0];
  const name = (own && property(own, "id").value) || input.name;

  const missing =
    input.declared?.reducedMotion === null ||
    (input.module !== undefined && (!own || !property(own, "reducedMotion").present));
  if (missing) errors.push(noReducedMotionForm(name));
  if (input.declared?.targets === null) errors.push(noEffectTargets(name));

  return {
    name,
    errors,
    targets: input.module ? effectTargets(input.module.content) : [],
  };
}
