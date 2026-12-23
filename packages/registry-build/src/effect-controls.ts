import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  type ControlOption,
  type EffectControl,
  type EffectPreset,
  effectControl,
  presetProblems,
} from "@kolamui/schema";
import { z } from "zod";
import type { ComponentDoc, ComponentProp } from "./component-docs.ts";

/**
 * The playground controls of Kolam's effects. Each effect folder holds `controls.ts`, a Zod schema
 * of the props its playground tunes, with a label and a group (and a unit or option labels where
 * they help) in each prop's `meta`. The build turns the schema into the item's `meta.controls` and
 * checks it against the props in the component's types, so the controls and the props can't drift.
 * `presets.ts` beside it holds the item's named presets, which become `meta.presets`.
 */

/** The package every motion-library item installs. Core components never do. */
export const motionPackage = "@kolamui/motion";

/**
 * The packages a motion-library item may install: Kolam's motion, Motion, the style helper every
 * component uses, and three.js for an item that draws a 3D scene, which says so with the `3d` tag.
 */
export const effectPackages: readonly string[] = [
  motionPackage,
  "motion",
  "tailwind-variants",
  "three",
];

/** One prop as Zod writes it in JSON Schema, with the `meta` fields the build reads. */
interface PropSchema {
  type?: string;
  enum?: (string | number)[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
  maxLength?: number;
  label?: string;
  /** The heading the control sits under, such as "Movement". */
  group?: string;
  /** `color-token` for a colour: the theme tokens it offers, with any other CSS colour allowed. */
  control?: string;
  unit?: string;
  /** Labels for some or all of a select's options, by value. */
  optionLabels?: Record<string, string>;
}

/** `chart-1` → "Chart 1", `normal` → "Normal". */
export function optionLabel(value: string | number): string {
  const words = String(value).replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function options(values: readonly (string | number)[], labels: Record<string, string> = {}) {
  return values.map(
    (value): ControlOption => ({ value, label: labels[String(value)] ?? optionLabel(value) }),
  );
}

/**
 * The controls a props schema describes, in the schema's order: a slider for a number with a
 * range, a select for a set of values, a toggle for a boolean, a text field for a string and a
 * colour for a set of theme tokens. Throws, naming each prop, when one can't be a control.
 */
export function controlsFromSchema(schema: z.ZodType): EffectControl[] {
  const json = z.toJSONSchema(schema, { io: "input" }) as {
    properties?: Record<string, PropSchema>;
  };
  const problems: string[] = [];
  const controls: EffectControl[] = [];
  for (const [prop, field] of Object.entries(json.properties ?? {})) {
    const fail = (message: string) => problems.push(`${prop}: ${message}`);
    if (!field.label) {
      fail('needs a label in its meta, such as .meta({ label: "Speed" }).');
      continue;
    }
    if (field.default === undefined) {
      fail("needs a default.");
      continue;
    }
    const shared = {
      prop,
      label: field.label,
      ...(field.group ? { group: field.group } : {}),
    };
    let control: unknown;
    if (field.control === "color-token") {
      control = {
        ...shared,
        control: "color-token",
        default: field.default,
        options: options(field.enum ?? [], field.optionLabels),
      };
    } else if (field.enum) {
      control = {
        ...shared,
        control: "select",
        default: field.default,
        options: options(field.enum, field.optionLabels),
      };
    } else if (field.type === "number" || field.type === "integer") {
      if (field.minimum === undefined || field.maximum === undefined) {
        fail("a number needs a min and a max to be a slider.");
        continue;
      }
      control = {
        ...shared,
        control: "slider",
        default: field.default,
        min: field.minimum,
        max: field.maximum,
        step:
          field.multipleOf ??
          (field.type === "integer" ? 1 : (field.maximum - field.minimum) / 100),
        ...(field.unit ? { unit: field.unit } : {}),
      };
    } else if (field.type === "boolean") {
      control = { ...shared, control: "toggle", default: field.default };
    } else if (field.type === "string") {
      control = {
        ...shared,
        control: "text",
        default: field.default,
        ...(field.maxLength ? { max: field.maxLength } : {}),
      };
    } else {
      fail("isn't a number, a set of values, a boolean, a string or a colour token.");
      continue;
    }
    const parsed = effectControl.safeParse(control);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) fail(issue.message);
      continue;
    }
    controls.push(parsed.data);
  }
  if (problems.length > 0) throw new Error(problems.join("\n"));
  return controls;
}

/** The string and number literals of a union written in source, such as `"sm" | "md"`. */
function literals(type: string): { values: string[]; onlyLiterals: boolean } {
  const parts = type.split("|").map((part) => part.trim());
  const values = parts
    .filter((part) => /^"[^"]*"$|^-?\d+(?:\.\d+)?$/.test(part))
    .map((part) => part.replace(/^"|"$/g, ""));
  return { values, onlyLiterals: values.length === parts.length };
}

/**
 * Where an effect's controls and its props disagree: a control for a prop it doesn't take, a
 * default that isn't the prop's own, a control kind that doesn't fit the prop's type, or options
 * the type doesn't allow. `colorTokens` are the names a `ColorToken` prop takes.
 */
export function controlProblems(
  controls: readonly EffectControl[],
  props: readonly ComponentProp[],
  colorTokens: readonly string[],
): string[] {
  const problems: string[] = [];
  for (const control of controls) {
    // The text of an effect such as text-shimmer is its children, which the props table omits.
    if (control.prop === "children") {
      if (control.control !== "text") problems.push("children: only a text control can set it.");
      continue;
    }
    const prop = props.find((candidate) => candidate.name === control.prop);
    if (!prop) {
      problems.push(`${control.prop}: the component has no such prop.`);
      continue;
    }
    if (prop.default !== undefined && prop.default !== JSON.stringify(control.default)) {
      problems.push(
        `${control.prop}: the control's default ${JSON.stringify(control.default)} isn't the prop's default ${prop.default}.`,
      );
    }
    const type = prop.type;
    const fits =
      control.control === "slider"
        ? type === "number"
        : control.control === "toggle"
          ? type === "boolean"
          : control.control === "text"
            ? type === "string"
            : true;
    if (!fits) problems.push(`${control.prop}: a ${control.control} can't set a ${type}.`);
    if (control.control === "color-token") {
      const values = control.options.map((option) => String(option.value));
      // A prop that takes a theme token or a project's own colour, and perhaps a few named tokens
      // first, such as a dot's `"faint-foreground" | "border" | ColorToken | CssColor`.
      const parts = type.split("|").map((part) => part.trim());
      const named = parts.filter((part) => part !== "ColorToken" && part !== "CssColor");
      const { values: extra, onlyLiterals } = literals(named.join(" | "));
      if (
        !parts.includes("ColorToken") ||
        !parts.includes("CssColor") ||
        (named.length > 0 && !onlyLiterals)
      ) {
        problems.push(
          `${control.prop}: a colour control sets a ColorToken | CssColor prop, not ${type}.`,
        );
      } else if (values.join() !== [...extra, ...colorTokens].join()) {
        problems.push(
          extra.length > 0
            ? `${control.prop}: its colours must be ${extra.join(", ")}, then the theme colour tokens.`
            : `${control.prop}: its colours must be the theme colour tokens.`,
        );
      }
    }
    if (control.control === "select" && type !== "string") {
      const { values, onlyLiterals } = literals(type);
      const offered = control.options.map((option) => String(option.value));
      const unknown = offered.filter((value) => !values.includes(value));
      if (unknown.length > 0) {
        problems.push(`${control.prop}: the type ${type} doesn't take ${unknown.join(", ")}.`);
      } else if (onlyLiterals && offered.length !== values.length) {
        problems.push(`${control.prop}: offer every value of ${type}.`);
      }
    }
  }
  return problems;
}

/**
 * An item's presets as `meta.presets` lists them, from the object `presets.ts` exports: each with
 * the name the `preset` prop takes, its label and the values it changes.
 */
export function presetsFromValues(
  values: Readonly<Record<string, EffectPreset["values"]>>,
): EffectPreset[] {
  return Object.entries(values).map(([name, changed]) => ({
    name,
    label: optionLabel(name),
    values: { ...changed },
  }));
}

/** Where an item's presets and its `preset` prop disagree: the names, or which comes first. */
export function presetPropProblems(
  presets: readonly EffectPreset[],
  props: readonly ComponentProp[],
): string[] {
  const prop = props.find((candidate) => candidate.name === "preset");
  if (!prop) return ["the component has no preset prop."];
  const names = presets.map((preset) => preset.name);
  const { values } = literals(prop.type);
  const problems: string[] = [];
  if ([...names].sort().join() !== [...values].sort().join()) {
    problems.push(`preset: the prop takes ${values.join(", ")}, not ${names.join(", ")}.`);
  }
  if (prop.default !== JSON.stringify(names[0])) {
    problems.push(`preset: the prop's default must be the first preset, "${names[0]}".`);
  }
  return problems;
}

interface EffectItemJson {
  name: string;
  kind: string;
  packages?: string[];
  meta?: { family?: unknown; tags?: unknown; reducedMotion?: unknown };
  /**
   * `false` for a component that uses the motion package for its own behaviour, such as the stat
   * card's number tick, rather than being an effect.
   */
  effect?: boolean;
}

interface EffectFields {
  controls: EffectControl[];
  presets: EffectPreset[];
  /** A background that can draw any moment at any size, from its `frame.ts`. */
  drawsMoments?: true;
}

/** The motion-library fields the build adds to an effect's `meta`, by item name. */
export type EffectMeta = ReadonlyMap<string, EffectFields>;

/** `three@^0.180.0` → `three`, `@kolamui/motion@1` → `@kolamui/motion`. */
const packageName = (spec: string) => spec.replace(/(?<=.)@.*$/, "");

/** The packages an item installs that a motion-library item may not, and `three` without `3d`. */
export function packageProblems(
  packages: readonly string[],
  tags: readonly unknown[] = [],
): string[] {
  const names = packages.map(packageName);
  const problems = names
    .filter((name) => !effectPackages.includes(name))
    .map((name) => `it can't install ${name}; an effect uses ${effectPackages.join(", ")} only`);
  if (names.includes("three") && !tags.includes("3d")) {
    problems.push("only an item that draws a 3D scene, tagged 3d, can install three");
  }
  return problems;
}

/**
 * Reads the controls and presets of every effect under `uiSrc` (packages/ui/src): each component
 * folder that has a family or installs @kolamui/motion. Fails, naming each item, when an effect is
 * missing its family, tags, reduced-motion form, controls or presets, when a background has no
 * `frame.ts` to draw any of its moments, when it installs a package an effect may not, or when its
 * controls or presets don't match its props.
 */
export async function readEffectMeta(
  uiSrc: string,
  docs: readonly Pick<ComponentDoc, "name" | "props">[],
): Promise<EffectMeta> {
  const colorTokens = await readColorTokens(path.join(uiSrc, "..", "system", "color.ts"));
  const found = new Map<string, EffectFields>();
  const problems: string[] = [];
  for (const name of (await readdir(uiSrc)).sort()) {
    const dir = path.join(uiSrc, name);
    if (!(await stat(dir)).isDirectory()) continue;
    const item = JSON.parse(await readFile(path.join(dir, "item.json"), "utf8")) as EffectItemJson;
    if (!["component", "hook"].includes(item.kind ?? "") || item.effect === false) continue;
    if (item.meta?.family === undefined && !item.packages?.includes(motionPackage)) continue;
    const missing: string[] = [];
    if (typeof item.meta?.family !== "string") missing.push("meta.family");
    if (!Array.isArray(item.meta?.tags)) missing.push("meta.tags");
    if (typeof item.meta?.reducedMotion !== "string" || !item.meta.reducedMotion.trim()) {
      missing.push("meta.reducedMotion");
    }
    const schemaFile = path.join(dir, "controls.ts");
    const hasSchema = await stat(schemaFile).then(
      () => true,
      () => false,
    );
    if (!hasSchema) missing.push("meta.controls (controls.ts, the schema of the props it tunes)");
    const presetsFile = path.join(dir, "presets.ts");
    const hasPresets = await stat(presetsFile).then(
      () => true,
      () => false,
    );
    if (!hasPresets) missing.push("meta.presets (presets.ts, its named presets)");
    const background = item.meta?.family === "backgrounds";
    // Read as text: a background's drawing may need a browser to load.
    const frame = await readFile(path.join(dir, "frame.ts"), "utf8").catch(() => "");
    if (background && !/\bcreateFrame\b/.test(frame)) {
      missing.push("a way to draw any moment at any size (frame.ts, exporting createFrame)");
    }
    const tags = Array.isArray(item.meta?.tags) ? item.meta.tags : [];
    for (const line of packageProblems(item.packages ?? [], tags))
      problems.push(`${name}: ${line}`);
    if (missing.length > 0) {
      problems.push(`${name}: an effect needs ${missing.join(", ")}`);
      continue;
    }
    const module = (await import(pathToFileURL(schemaFile).href)) as { controls?: unknown };
    // Checked by shape: the UI package may load its own copy of Zod.
    if (
      typeof module.controls !== "object" ||
      module.controls === null ||
      !("_zod" in module.controls)
    ) {
      problems.push(
        `${name}: controls.ts must export controls, a Zod object of the props it tunes`,
      );
      continue;
    }
    let controls: EffectControl[];
    try {
      controls = controlsFromSchema(module.controls as z.ZodType);
    } catch (error) {
      for (const line of (error as Error).message.split("\n")) problems.push(`${name}: ${line}`);
      continue;
    }
    const props = docs.find((doc) => doc.name === name)?.props ?? [];
    for (const line of controlProblems(controls, props, colorTokens)) {
      problems.push(`${name}: ${line}`);
    }
    for (const control of controls) {
      if (!control.group) {
        problems.push(
          `${name}: ${control.prop}: needs a group in its meta, such as "Movement", for its heading.`,
        );
      }
    }
    const exported = Object.entries(
      (await import(pathToFileURL(presetsFile).href)) as Record<string, unknown>,
    ).find(([key]) => key.endsWith("Presets"))?.[1];
    if (typeof exported !== "object" || exported === null) {
      problems.push(`${name}: presets.ts must export its presets, such as ${name}Presets.`);
      continue;
    }
    const presets = presetsFromValues(exported as Record<string, EffectPreset["values"]>);
    for (const line of [
      ...presetProblems(presets, controls),
      ...presetPropProblems(presets, props),
    ])
      problems.push(`${name}: ${line}`);
    found.set(name, { controls, presets, ...(background ? { drawsMoments: true } : {}) });
  }
  if (problems.length > 0) {
    throw new Error(
      `Effect controls can't be built:\n${problems.map((problem) => `  ${problem}`).join("\n")}`,
    );
  }
  return found;
}

/** The theme colour tokens effects take, from the shared colour module. */
async function readColorTokens(file: string): Promise<string[]> {
  const module = (await import(pathToFileURL(file).href)) as { colorTokens?: readonly string[] };
  return [...(module.colorTokens ?? [])];
}
