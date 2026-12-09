import type { EffectControl } from "@kolamui/schema";

/**
 * The rules every playground shares: what each control holds, how its value is read from and
 * written to the query string, and which values differ from the defaults. A control is the
 * `meta.controls` shape the registry publishes, so an effect's playground is built straight from
 * its item, and a motion preset's from controls written the same way.
 */

export type PlaygroundControl = EffectControl;

/** What one control holds: a number, a choice, a boolean or text. */
export type ControlValue = string | number | boolean;

/** Every control's value, by prop name. */
export type ControlValues = Readonly<Record<string, ControlValue>>;

/** Every control at its default. */
export function defaultValues(controls: readonly PlaygroundControl[]): ControlValues {
  return Object.fromEntries(controls.map((control) => [control.prop, control.default]));
}

/** True when a slider value sits on one of its steps. */
function onStep(value: number, control: Extract<PlaygroundControl, { control: "slider" }>) {
  const steps = (value - control.min) / control.step;
  return Math.abs(steps - Math.round(steps)) < 1e-6;
}

/**
 * The value a query string gives a control, or undefined when it isn't one the control takes: a
 * number off the slider's range or steps, a choice it doesn't offer, a word other than true or
 * false, or text that is empty or too long.
 */
export function parseValue(control: PlaygroundControl, raw: string): ControlValue | undefined {
  switch (control.control) {
    case "slider": {
      if (!/^-?\d+(?:\.\d+)?$/.test(raw)) return undefined;
      const value = Number(raw);
      if (value < control.min || value > control.max || !onStep(value, control)) return undefined;
      return value;
    }
    case "select":
    case "color-token":
      return control.options.find((option) => String(option.value) === raw)?.value;
    case "toggle":
      return raw === "true" ? true : raw === "false" ? false : undefined;
    case "text":
      if (raw.trim() === "" || (control.max !== undefined && raw.length > control.max)) {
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
 * The values a query string sets, every other control at its default, and the names of the
 * query values that were ignored because the control doesn't take them.
 */
export function valuesFromQuery(
  controls: readonly PlaygroundControl[],
  query: URLSearchParams,
): { values: ControlValues; invalid: string[] } {
  const values: Record<string, ControlValue> = { ...defaultValues(controls) };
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

/** The controls whose value differs from their default, in the controls' order. */
export function changedControls(
  controls: readonly PlaygroundControl[],
  values: ControlValues,
): PlaygroundControl[] {
  return controls.filter((control) => {
    const value = values[control.prop];
    return value !== undefined && value !== control.default;
  });
}

/**
 * The query string for a setup: only the controls changed from their defaults, so a default
 * setup has none. `keep` carries other parameters of the page's URL along.
 */
export function queryFor(
  controls: readonly PlaygroundControl[],
  values: ControlValues,
  keep?: URLSearchParams,
): string {
  const query = new URLSearchParams();
  const own = new Set(controls.map((control) => control.prop));
  for (const [key, value] of keep ?? []) if (!own.has(key)) query.append(key, value);
  for (const control of changedControls(controls, values)) {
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
