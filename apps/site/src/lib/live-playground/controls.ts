import type { EffectControl } from "@kolamui/schema";
import { parseColour } from "./colour.ts";

/**
 * The rules every playground shares: what each control holds, how its value is read from and
 * written to the query string, and which values differ from the defaults. A control is the
 * `meta.controls` shape the registry publishes, so an effect's playground is built straight from
 * its item, and a motion preset's from controls written the same way.
 */

/**
 * Easing cards: one card per easing token, each with its curve drawn. A motion preset's Easing
 * control; the registry's controls have no such kind.
 */
export interface EasingControl {
  prop: string;
  label: string;
  control: "easing";
  default: string;
  /** Each easing, with its curve as the four numbers of a `cubic-bezier()`. */
  options: { value: string; label: string; curve: readonly [number, number, number, number] }[];
}

/**
 * A number field: a component prop of type `number`, kept between `min` and `max` and on whole
 * steps of `step`. A component preview's control; the registry's controls have no such kind.
 */
export interface NumberControl {
  prop: string;
  label: string;
  control: "number";
  default: number;
  min: number;
  max: number;
  step: number;
}

/**
 * One control of a playground: an entry of an item's `meta.controls`, an easing control or a
 * number field. A playground can also turn a control off, or show a word in place of its value.
 */
export type PlaygroundControl = (EffectControl | EasingControl | NumberControl) & {
  /** Shown but not changeable, such as a spring's Duration. */
  readonly disabled?: boolean;
  /** Shown in place of the value, such as "spring". */
  readonly valueLabel?: string;
  /** How a choice is shown: a row of options however many there are, or a select. */
  readonly appearance?: "segmented" | "select";
  /** A choice of icons by name, such as `plus`, which the preview resolves from its short list. */
  readonly icon?: boolean;
};

/** What one control holds: a number, a choice, a boolean or text. */
export type ControlValue = string | number | boolean;

/** Every control's value, by prop name. */
export type ControlValues = Readonly<Record<string, ControlValue>>;

/** Every control at its default. */
export function defaultValues(controls: readonly PlaygroundControl[]): ControlValues {
  return Object.fromEntries(controls.map((control) => [control.prop, control.default]));
}

/** True when a slider value sits on one of its steps. Its default counts as one. */
function onStep(
  value: number,
  control: Extract<PlaygroundControl, { control: "slider" | "number" }>,
) {
  if (value === control.default) return true;
  const steps = (value - control.min) / control.step;
  return Math.abs(steps - Math.round(steps)) < 1e-6;
}

/**
 * The value a query string gives a control, or undefined when it isn't one the control takes: a
 * number off the slider's range or steps, a choice it doesn't offer, something other than a plain
 * colour, a word other than true or false, or text that is empty or too long.
 */
export function parseValue(control: PlaygroundControl, raw: string): ControlValue | undefined {
  // A control that is off holds only its default.
  if (control.disabled) return raw === String(control.default) ? control.default : undefined;
  switch (control.control) {
    case "slider": {
      if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return undefined;
      const value = Number(raw);
      if (value < control.min || value > control.max || !onStep(value, control)) return undefined;
      return value;
    }
    case "number": {
      if (!/^-?\d{1,9}(?:\.\d{1,4})?$/.test(raw)) return undefined;
      const value = Number(raw);
      if (value < control.min || value > control.max || !onStep(value, control)) return undefined;
      return value;
    }
    case "color-token":
      // One of its theme tokens, or a colour of the reader's own.
      return control.options.find((option) => option.value === raw)?.value ?? parseColour(raw);
    case "select":
    case "easing":
      return control.options.find((option) => String(option.value) === raw)?.value;
    case "toggle":
      return raw === "true" ? true : raw === "false" ? false : undefined;
    case "text":
      if (
        raw.trim() === "" ||
        (control.max !== undefined && raw.length > control.max) ||
        // Plain text on one line: no control characters such as line breaks.
        // biome-ignore lint/suspicious/noControlCharactersInRegex: matching them is the point.
        /[\u0000-\u001f\u007f]/.test(raw)
      ) {
        return undefined;
      }
      return raw;
  }
}

/** True when a value is one the control could hold. */
export function isValidValue(control: PlaygroundControl, value: ControlValue): boolean {
  return parseValue(control, String(value)) !== undefined;
}

/**
 * The values a query string sets, every other control at its default (or its value in `base`),
 * and the names of the query values that were ignored because the control doesn't take them.
 */
export function valuesFromQuery(
  controls: readonly PlaygroundControl[],
  query: URLSearchParams,
  base?: ControlValues,
): { values: ControlValues; invalid: string[] } {
  const values: Record<string, ControlValue> = { ...defaultValues(controls), ...base };
  const invalid: string[] = [];
  for (const control of controls) {
    const raw = query.get(control.prop);
    if (raw === null) continue;
    const value = parseValue(control, raw);
    if (value === undefined) invalid.push(control.prop);
    else values[control.prop] = value;
  }
  return { values, invalid };
}

/** The controls whose value differs from their default, or from `base`, in the controls' order. */
export function changedControls(
  controls: readonly PlaygroundControl[],
  values: ControlValues,
  base?: ControlValues,
): PlaygroundControl[] {
  return controls.filter((control) => {
    const value = values[control.prop];
    return value !== undefined && value !== (base?.[control.prop] ?? control.default);
  });
}

/**
 * The query string for a setup: only the controls changed from their defaults, or from `base`, so
 * a default setup has none. `keep` carries other parameters of the page's URL along.
 */
export function queryFor(
  controls: readonly PlaygroundControl[],
  values: ControlValues,
  keep?: URLSearchParams,
  base?: ControlValues,
): string {
  const query = new URLSearchParams();
  const own = new Set(controls.map((control) => control.prop));
  for (const [key, value] of keep ?? []) if (!own.has(key)) query.append(key, value);
  for (const control of changedControls(controls, values, base)) {
    query.set(control.prop, String(values[control.prop]));
  }
  return query.toString();
}

/** How a slider's value reads next to its label: "60%", "0.2", "1,284". */
export function sliderLabel(
  control: Extract<PlaygroundControl, { control: "slider" }>,
  value: number,
): string {
  const decimals = Math.max(0, -Math.floor(Math.log10(control.step)));
  const number = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(control.step) ? 0 : Math.min(decimals, 2),
    maximumFractionDigits: Math.min(decimals, 4),
  }).format(value);
  return control.unit ? `${number}${control.unit === "%" ? "" : " "}${control.unit}` : number;
}

/** An easing's curve drawn in a `size` × `size` box, time left to right, as an SVG path. */
export function easePath(curve: readonly [number, number, number, number], size: number): string {
  const [x1, y1, x2, y2] = curve;
  const x = (value: number) => Math.round(value * size * 100) / 100;
  const y = (value: number) => Math.round((1 - value) * size * 100) / 100;
  return `M0 ${size} C${x(x1)} ${y(y1)} ${x(x2)} ${y(y2)} ${size} 0`;
}
