import type { DemoControl, ExampleControls } from "@internal/ui/system/demo-controls";
import {
  type ControlValues,
  changedControls,
  defaultValues,
  type PlaygroundControl,
  parseValue,
} from "@/lib/live-playground/controls";
import { propParamPrefix } from "./preview-settings";

/**
 * The props a component example lets its preview tune: its demo file's `controls`, drawn in the
 * Customise rail's Props group, carried to the preview route as `p.<prop>` and written into the
 * caption under the stage. They are never stored, so every page starts from the defaults.
 */

/** An example's controls as the Customise panel takes them. Each is a registry control kind. */
export function playgroundControls(controls: readonly DemoControl[]): PlaygroundControl[] {
  return controls.map((control) => {
    if (control.control === "toggle") {
      const { written: _written, ...rest } = control;
      return rest;
    }
    if (control.control === "select") {
      return { ...control, options: control.options.map((option) => ({ ...option })) };
    }
    return { ...control };
  });
}

/** The props of `p.<prop>` query values: declared props only, each a value its control takes. */
export function propsFromSearch(
  controls: readonly PlaygroundControl[],
  search: Readonly<Record<string, string | string[] | undefined>>,
): ControlValues {
  const values: Record<string, string | number | boolean> = { ...defaultValues(controls) };
  for (const control of controls) {
    const raw = search[`${propParamPrefix}${control.prop}`];
    if (typeof raw !== "string") continue;
    const value = parseValue(control, raw);
    if (value !== undefined) values[control.prop] = value;
  }
  return values;
}

/** The props changed from their defaults, which is all the preview route needs. */
export function changedProps(
  controls: readonly PlaygroundControl[],
  values: ControlValues,
): Record<string, string | number | boolean> {
  return Object.fromEntries(
    changedControls(controls, values).map((control) => [control.prop, values[control.prop]]),
  ) as Record<string, string | number | boolean>;
}

/** One prop in the caption, and whether it differs from the example's default. */
export interface CaptionProp {
  text: string;
  changed: boolean;
}

/**
 * The caption under the stage: the example's root element with the props that are set, a changed
 * one marked, such as `<Field label="Email" labelPlacement="floating" required>`. A toggle that is
 * off by default and still off, and a choice at its default, are left out.
 */
export function captionFor(
  example: ExampleControls,
  values: ControlValues,
): { open: string; props: CaptionProp[]; close: string } {
  const match = /^(<[^\s>]+(?:\s[^>]*?)?)\s*(\/?>)$/.exec(example.caption.trim());
  const open = match?.[1] ?? example.caption;
  const close = match?.[2] ?? ">";
  const props: CaptionProp[] = [];
  for (const control of example.controls) {
    const value = values[control.prop] ?? control.default;
    const changed = value !== control.default;
    if (control.control === "toggle") {
      if (value === true) props.push({ text: control.written ?? control.prop, changed });
      // A switch that is on by default and turned off is written out, so the change shows; one
      // written as content, such as `description="…"`, is simply left out.
      else if (changed && !control.written)
        props.push({ text: `${control.prop}={false}`, changed });
      continue;
    }
    if (!changed) continue;
    const text =
      typeof value === "string" ? `${control.prop}="${value}"` : `${control.prop}={${value}}`;
    props.push({ text, changed });
  }
  return { open, props, close };
}

/** The caption as one line of text. */
export function captionText(example: ExampleControls, values: ControlValues): string {
  const { open, props, close } = captionFor(example, values);
  return `${[open, ...props.map((prop) => prop.text)].join(" ")}${close}`;
}
