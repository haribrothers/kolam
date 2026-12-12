import type { DemoControl, ExampleControls } from "@internal/ui/system/demo-controls";
import {
  type ControlValues,
  changedControls,
  defaultValues,
  type PlaygroundControl,
  parseValue,
} from "@/lib/live-playground/controls";
import { iconElement } from "./generated-controls";
import { propParamPrefix } from "./preview-settings";

/**
 * The props a component example lets its preview tune: its demo file's `controls`, drawn in the
 * Customise rail's Props group, carried to the preview route as `p.<prop>` and written into the
 * caption under the stage. They are never stored, so every page starts from the defaults.
 */

/**
 * An example's Props controls as the preview uses them: the controls it declares, then the ones
 * generated from its component's typed props (see generated-controls.ts) for the props it leaves
 * to the component.
 */
export interface TunedExample extends ExampleControls {
  /**
   * The props whose controls were generated. The example passes them to its root component, which
   * takes only the ones the reader changed, so at the defaults it renders exactly as written.
   */
  readonly generatedProps?: readonly string[];
  /**
   * The root component's element, such as `<Input>`, when it sits inside the declared caption's
   * element: the caption writes the generated props on it.
   */
  readonly generatedCaption?: string;
}

/**
 * The controls a preview offers on an example: what it declares, merged with the controls
 * generated for a default example, a declared prop winning over a generated one of the same name.
 * Undefined when there are none.
 */
export function tunedExample(
  declared: ExampleControls | undefined,
  generated: ExampleControls | undefined,
): TunedExample | undefined {
  if (!generated) return declared;
  if (!declared) return { ...generated, generatedProps: generated.controls.map((c) => c.prop) };
  const own = new Set(declared.controls.map((control) => control.prop));
  const rest = generated.controls.filter((control) => !own.has(control.prop));
  if (rest.length === 0) return declared;
  return {
    controls: [...declared.controls, ...rest],
    caption: declared.caption,
    generatedProps: rest.map((control) => control.prop),
    generatedCaption: generated.caption,
  };
}

/**
 * The props an example renders with: every declared prop at its value, and each generated one
 * only once the reader changed it.
 */
export function exampleValues(
  example: TunedExample | undefined,
  controls: readonly PlaygroundControl[],
  search: Readonly<Record<string, string | string[] | undefined>>,
): ControlValues {
  if (!example) return {};
  const values = propsFromSearch(controls, search);
  const generated = new Set(example.generatedProps ?? []);
  if (generated.size === 0) return values;
  const changed = changedProps(controls, values);
  return Object.fromEntries(
    Object.entries(values).filter(([prop]) => !generated.has(prop) || prop in changed),
  ) as ControlValues;
}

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
 * One element of the caption: its opening, the props set on it and its close, then the text
 * content the reader typed and the closing tag, such as `>Save</Button>`.
 */
export interface CaptionElement {
  open: string;
  props: CaptionProp[];
  close: string;
  content?: CaptionProp;
  end?: string;
}

/** `<Field label="Email">` → its opening `<Field label="Email"` and close `>`. */
function splitCaption(caption: string): { open: string; close: string } {
  const match = /^(<[^\s>]+(?:\s[^>]*?)?)\s*(\/?>)$/.exec(caption.trim());
  return { open: match?.[1] ?? caption, close: match?.[2] ?? ">" };
}

/** How the caption writes a control's prop at a value, or null when it leaves it out. */
function captionProp(
  control: ExampleControls["controls"][number],
  values: ControlValues,
): CaptionProp | null {
  const value = values[control.prop] ?? control.default;
  const changed = value !== control.default;
  if (control.control === "toggle") {
    if (value === true) return { text: control.written ?? control.prop, changed };
    // A switch that is on by default and turned off is written out, so the change shows; one
    // written as content, such as `description="…"`, is simply left out.
    if (changed && !control.written) return { text: `${control.prop}={false}`, changed };
    return null;
  }
  if (!changed) return null;
  if (control.control === "select" && control.icon) {
    const icon = value === "none" ? "null" : `<${iconElement(String(value))} />`;
    return { text: `${control.prop}={${icon}}`, changed };
  }
  // Text with a double quote in it is written as a JavaScript string, as JSX needs.
  const text =
    typeof value === "string"
      ? value.includes('"')
        ? `${control.prop}={${JSON.stringify(value)}}`
        : `${control.prop}="${value}"`
      : `${control.prop}={${value}}`;
  return { text, changed };
}

/**
 * The caption under the stage: the example's root element with the props that are set, a changed
 * one marked, such as `<Field label="Email" labelPlacement="floating" required>`. A toggle that is
 * off by default and still off, and a choice at its default, are left out. Generated props of a
 * control inside the root element are written on that control's own element, `inner`, once any
 * is set, such as `<Field label="Email"> <Input size="sm">`.
 */
export function captionFor(
  example: TunedExample,
  values: ControlValues,
): CaptionElement & { inner?: CaptionElement } {
  const onInner = new Set(example.generatedCaption ? (example.generatedProps ?? []) : []);
  const props: CaptionProp[] = [];
  const innerProps: CaptionProp[] = [];
  let content: Pick<CaptionElement, "content" | "end"> | undefined;
  for (const control of example.controls) {
    if (control.prop === "children") {
      // Text content goes between the tags once changed: `<Button>Save</Button>`.
      const value = values.children ?? control.default;
      if (value !== control.default) content = textContent(example.caption, String(value));
      continue;
    }
    const prop = captionProp(control, values);
    if (prop) (onInner.has(control.prop) ? innerProps : props).push(prop);
  }
  const root = { ...splitCaption(example.caption), props, ...content };
  if (!example.generatedCaption || innerProps.length === 0) return root;
  return { ...root, inner: { ...splitCaption(example.generatedCaption), props: innerProps } };
}

/** The content and closing tag of `<Button>` with the text `Save`. */
function textContent(caption: string, text: string): Pick<CaptionElement, "content" | "end"> {
  const tag = /^<([^\s>/]+)/.exec(caption.trim())?.[1] ?? "";
  return { content: { text, changed: true }, end: `</${tag}>` };
}

const elementText = ({ open, props, close, content, end }: CaptionElement) =>
  `${[open, ...props.map((prop) => prop.text)].join(" ")}${close}${content ? `${content.text}${end ?? ""}` : ""}`;

/** The caption as one line of text. */
export function captionText(example: TunedExample, values: ControlValues): string {
  const caption = captionFor(example, values);
  return caption.inner
    ? `${elementText(caption)} ${elementText(caption.inner)}`
    : elementText(caption);
}

/**
 * Whether the stage shows one instance instead of the example: on the default example of a
 * component with a playground, once any prop differs from its default. A component whose default
 * example is already one instance has no playground and keeps showing it.
 */
export function showsSingleInstance(
  slug: string | undefined,
  hasPlayground: boolean,
  changed: Readonly<Record<string, unknown>>,
): boolean {
  return (slug ?? "default") === "default" && hasPlayground && Object.keys(changed).length > 0;
}

/** The props the single instance renders with: the playground's own values, then every value set. */
export function playgroundProps(
  defaults: Readonly<Record<string, string | number>>,
  values: ControlValues,
): ControlValues {
  return { ...defaults, ...values };
}
