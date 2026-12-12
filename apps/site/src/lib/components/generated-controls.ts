import type { ComponentProp } from "@internal/registry-build/component-docs";
import type { DemoControl, ExampleControls } from "@internal/ui/system/demo-controls";

/**
 * The Props controls of a default example, built from the component's typed
 * props: a union of string literals is a choice (a segmented control up to four options, a select
 * past that), a `boolean` is a switch. Props that take content (`ReactNode`, `ReactElement`),
 * functions or objects are left out, as are required props and props with no documented default,
 * since every control starts at the documented default. The default example passes each one to
 * its root component, and the caption names that component. An example that declares controls of
 * its own, such as a form control's Field options, gets these after them for the props it leaves
 * out (see tunedExample).
 */

/** A choice of up to this many options is a segmented control; more is a select. */
const segmentedUpTo = 4;

/**
 * Props no generated control sets on any component: each hands the example's state or rendering
 * to the reader, which the example owns, or moves focus as the page loads.
 */
export const skippedEverywhere: Readonly<Record<string, string>> = {
  asChild: "Radix only; renders the child element instead, which the example doesn't have.",
  render: "Swaps the rendered element, which needs an element, not a switch.",
  open: "Controlled open state; the example opens and closes itself.",
  defaultOpen: "Opens a popup on load, covering the stage and taking focus.",
  checked: "Controlled checked state; the example owns it.",
  defaultChecked: "Initial state only; changing it after the first render does nothing.",
  pressed: "Controlled pressed state; the example owns it.",
  defaultPressed: "Initial state only; changing it after the first render does nothing.",
  defaultOverflowOpen: "Opens the overflow menu on load, covering the stage.",
  autoFocus: "Moves focus into the stage as it renders, away from the docs page.",
};

/**
 * Props left out for one component, with the reason: each would break its default example or
 * set something the example can't show.
 */
export const skippedFor: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "alert-dialog": {
    destructive: "The example confirms a deletion, so its dialogs are always destructive.",
  },
  attachment: {
    kind: "Each attachment's kind comes from its file; the list shows files and images together.",
  },
  "button-group": {
    attached: "The example's groups are attached by design; the control would start on Off.",
  },
  calendar: {
    mode: "Range and multiple change the value's type; the example's handlers take one date.",
  },
  chart: {
    highlightLast: "The example highlights the latest month; the control would start on Off.",
  },
  "code-block": {
    lineNumbers: "The example shows line numbers to point at its highlighted line.",
  },
  "data-table": {
    virtualize: "Needs a fixed-height scroll container, which the example doesn't have.",
  },
  "file-upload": {
    multiple: "The example's drop zone takes several files; the control would start on Off.",
  },
  "message-scroller": {
    streaming: "The example streams its own reply and sets this as it goes.",
  },
  "prompt-input": {
    status: "The example sets it itself: streaming after a send, ready after Stop.",
  },
  stepper: {
    clickable: "The example's steps are clickable so it can move between them.",
  },
};

/** `showValue` → "Show value". */
function labelOf(prop: string): string {
  const words = prop.replace(/([a-z0-9])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * `first-use` → "First use". A scale of short names such as `sm | md | lg | icon` keeps every
 * option as written, so the row reads as one scale.
 */
function optionLabels(values: readonly string[]): string[] {
  if (values.some((value) => value.length <= 2)) return [...values];
  return values.map((value) => {
    const words = value.replace(/-/g, " ");
    return words.charAt(0).toUpperCase() + words.slice(1);
  });
}

/** The values of a union of string literals, such as `"sm" | "md"`, or undefined for any other type. */
export function literalUnion(type: string): string[] | undefined {
  const parts = type.split("|").map((part) => part.trim());
  if (parts.length < 2) return undefined;
  const values: string[] = [];
  for (const part of parts) {
    const match = /^"([^"\\]*)"$/.exec(part);
    if (!match) return undefined;
    values.push(match[1] ?? "");
  }
  return values;
}

/** `"md"` → `md`; anything that isn't a quoted string is undefined. */
function stringDefault(value: string | undefined): string | undefined {
  const match = value ? /^"([^"\\]*)"$/.exec(value.trim()) : null;
  return match ? match[1] : undefined;
}

/** `Field`'s deprecated `orientation` and the like say so in their description. */
const deprecated = (prop: ComponentProp) => /\bdeprecated\b/i.test(prop.description ?? "");

/** The controls built from a component's props, in the props' order. */
export function generatedControls(name: string, props: readonly ComponentProp[]): DemoControl[] {
  const skipped = skippedFor[name] ?? {};
  const controls: DemoControl[] = [];
  for (const prop of props) {
    if (prop.required || prop.name in skippedEverywhere || prop.name in skipped) continue;
    if (deprecated(prop)) continue;
    if (prop.type === "boolean") {
      const value = prop.default?.trim();
      // A boolean with no documented default is off, as an absent prop is.
      if (value !== undefined && value !== "true" && value !== "false") continue;
      controls.push({
        prop: prop.name,
        label: labelOf(prop.name),
        control: "toggle",
        default: value === "true",
      });
      continue;
    }
    const values = literalUnion(prop.type);
    const initial = stringDefault(prop.default);
    if (!values || initial === undefined || !values.includes(initial)) continue;
    controls.push({
      prop: prop.name,
      label: labelOf(prop.name),
      control: "select",
      default: initial,
      options: optionLabels(values).map((label, index) => ({
        value: values[index] ?? label,
        label,
      })),
      appearance: values.length <= segmentedUpTo ? "segmented" : "select",
    });
  }
  return controls;
}

const pascal = (name: string) =>
  name.replace(/(^|-)([a-z0-9])/g, (_, __: string, c: string) => c.toUpperCase());

/**
 * A default example's generated controls with the caption's root element, such as `<Button>`, or
 * undefined when no prop of the component can be set by a control.
 */
export function generatedExampleControls(
  name: string,
  props: readonly ComponentProp[],
): ExampleControls | undefined {
  const controls = generatedControls(name, props);
  return controls.length > 0 ? { controls, caption: `<${pascal(name)}>` } : undefined;
}
