import type { ComponentProp } from "@internal/registry-build/component-docs";
import type {
  DemoControl,
  ExampleControls,
  PlaygroundDefaults,
} from "@internal/ui/system/demo-controls";

/**
 * The Props controls of a default example, built from the component's typed props:
 * - a union of string literals is a choice (a segmented control up to four options, a select past
 *   that), and a `boolean` a switch, each starting at the documented default;
 * - an icon slot (`icon`, `startIcon`, `endIcon` or another `…Icon` of type `ReactNode`) is a
 *   select of a few icons, starting at None;
 * - a text prop (`label`, `title`, `description`, `placeholder` and other free `string` or text
 *   `ReactNode` props) is a text field, and a `number` a number field, each starting at the
 *   example's own value, its playground's `defaults`, or else the documented default.
 * The playground's text content, `children`, is a text field too. Required props are left out
 * unless the playground starts them, as are props that take elements, functions or objects, and
 * the props skipped below; the Props group names every one of them under "Not adjustable here".
 * An example that declares controls of its own, such as a form control's Field options, gets
 * these after them for the props it leaves out (see tunedExample).
 */

/** A choice of up to this many options is a segmented control; more is a select. */
const segmentedUpTo = 4;

/** The longest text a text field takes, unless the example's own text is longer. */
export const textMax = 80;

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
    rowHeight: "Only measured by the virtual list, which the example doesn't use.",
  },
  "file-upload": {
    multiple: "The example's drop zone takes several files; the control would start on Off.",
    maxSize: "Only checked against a dropped file, in bytes, which the stage can't show.",
  },
  "message-scroller": {
    streaming: "The example streams its own reply and sets this as it goes.",
  },
  "number-field": {
    label: "The example's Field gives the label; the field's own would add a second one.",
  },
  "prompt-input": {
    status: "The example sets it itself: streaming after a send, ready after Stop.",
  },
  spinner: {
    delay: "Only delays the spinner's first paint, which the preview reloads past.",
  },
  stepper: {
    clickable: "The example's steps are clickable so it can move between them.",
  },
};

/**
 * The range of a number field whose description gives none, where the general one (0 to four
 * times its starting value) would offer values that break or say nothing on the stage.
 */
export const numberRanges: Readonly<Record<string, Readonly<Record<string, [number, number]>>>> = {
  "aspect-ratio": { ratio: [0.25, 4] },
  breadcrumb: { maxItems: [2, 5] },
  carousel: { slidesPerView: [1, 3], defaultIndex: [0, 3] },
  illustration: { size: [48, 320] },
  pagination: { page: [1, 10], pageCount: [1, 50], siblingCount: [0, 3] },
  questionnaire: { defaultStep: [0, 2] },
  slider: { step: [1, 50] },
  "stat-card": { delta: [-100, 100] },
  stepper: { current: [0, 2] },
  "number-field": { step: [1, 100] },
  "time-picker": { step: [1, 60] },
  textarea: { minRows: [1, 12], maxRows: [1, 24] },
};

/**
 * Event handlers a component takes from its native element, which its Props table leaves to that
 * element's own docs; the Props group names them with the props it can't adjust.
 */
export const nativeHandlers: Readonly<Record<string, readonly string[]>> = {
  button: ["onClick"],
};

/** The icons an icon slot offers, by the name the preview route carries, with their labels. */
export const previewIcons = [
  { value: "none", label: "None" },
  { value: "arrow-right", label: "Arrow right" },
  { value: "plus", label: "Plus" },
  { value: "download", label: "Download" },
  { value: "check", label: "Check" },
  { value: "search", label: "Search" },
] as const;
export type PreviewIconName = (typeof previewIcons)[number]["value"];

/** `arrow-right` → `ArrowRightIcon`, the element the caption writes. */
export const iconElement = (name: string) =>
  `${name.replace(/(^|-)([a-z])/g, (_, __: string, c: string) => c.toUpperCase())}Icon`;

/** `showValue` → "Show value"; the playground's text content, `children`, is its "Label". */
function labelOf(prop: string): string {
  if (prop === "children") return "Label";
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

/**
 * Named unions of string literals that a Props table writes by name, such as `AvatarSize`, with
 * their values as the component's source declares them.
 */
export const namedUnions: Readonly<Record<string, readonly string[]>> = {
  AvatarSize: ["xs", "sm", "md", "lg", "xl"],
  SidebarCollapsible: ["icon", "offcanvas", "none"],
  ToastVariant: ["default", "success", "warning", "error", "info", "loading"],
};

/** The values of a union of string literals, such as `"sm" | "md"`, or undefined for any other type. */
export function literalUnion(type: string): string[] | undefined {
  const named = namedUnions[type.trim()];
  if (named) return [...named];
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

/** `"md"` or `'md'` → `md`; anything that isn't a quoted string is undefined. */
function stringDefault(value: string | undefined): string | undefined {
  const match = value ? /^(?:"([^"\\]*)"|'([^'\\]*)')$/.exec(value.trim()) : null;
  return match ? (match[1] ?? match[2]) : undefined;
}

/** `600` → 600; anything that isn't a plain number is undefined. */
function numberDefault(value: string | undefined): number | undefined {
  return value && /^-?\d+(?:\.\d+)?$/.test(value.trim()) ? Number(value) : undefined;
}

/** `Field`'s deprecated `orientation` and the like say so in their description. */
const deprecated = (prop: ComponentProp) => /\bdeprecated\b/i.test(prop.description ?? "");

/** An icon slot: `icon`, `startIcon`, `suggestionIcon` and the like, taking a `ReactNode`. */
const isIconSlot = (prop: ComponentProp) =>
  /^(?:icon|[a-z][A-Za-z]*Icon)$/.test(prop.name) && prop.type === "ReactNode";

/**
 * A prop that takes words the reader sees: a label, title, description, placeholder, message
 * or the like, as a plain `string` or a `ReactNode`. Names, ids, URLs and values are left out.
 */
const isTextProp = (prop: ComponentProp) =>
  (prop.type === "string" || prop.type === "ReactNode") &&
  (/^(?:label|title|description|placeholder|hint|detail|note|content|error|caption|shortcut|display)$/.test(
    prop.name,
  ) ||
    /^[a-z][A-Za-z]*(?:Text|Label|Message|Hint|Title|Announcement)$/.test(prop.name));

/** A prop that takes one number, such as `ratio` or `max`. */
const isNumberProp = (prop: ComponentProp) => /^number(?: \| null)?$/.test(prop.type);

/**
 * The range a number prop's description gives, such as "from 0 to 100", "0–100" or "from 1 to 3",
 * or undefined when it gives none.
 */
export function documentedRange(description: string | undefined): [number, number] | undefined {
  const match = /(?:from )?(-?\d+(?:\.\d+)?)\s*(?:–|to)\s*(-?\d+(?:\.\d+)?)\b/.exec(
    description ?? "",
  );
  if (!match) return undefined;
  const [min, max] = [Number(match[1]), Number(match[2])];
  return min < max ? [min, max] : undefined;
}

/**
 * A number field for a prop: its range from the table above or its description, or else from 0
 * to four times its starting value and at least 100, so a value from the URL can't ask the stage
 * for a million rows. Whole steps unless it starts on a fraction.
 */
function numberControl(
  name: string,
  prop: ComponentProp,
  initial: number,
): DemoControl | undefined {
  const range = numberRanges[name]?.[prop.name] ?? documentedRange(prop.description);
  const [min, max] = range ?? [0, Math.max(100, initial * 4)];
  if (initial < min || initial > max) return undefined;
  return {
    prop: prop.name,
    label: labelOf(prop.name),
    control: "number",
    default: initial,
    min,
    max,
    step: Number.isInteger(initial) ? 1 : 0.01,
  };
}

/**
 * A text field starting at `initial`, taking up to 80 characters or the example's own length.
 * The playground's text content is its "Label", or its "Text" when it is a sentence.
 */
function textControl(prop: string, initial: string): DemoControl {
  const sentence = initial.split(" ").length >= 4;
  return {
    prop,
    label: prop === "children" && sentence ? "Text" : labelOf(prop),
    control: "text",
    default: initial,
    max: Math.max(textMax, initial.length),
  };
}

/**
 * The controls built from a component's props, in the props' order, then a text field for the
 * playground's text content when it starts with one. `defaults` are the example's own text and
 * numbers, from the component's playground.
 */
export function generatedControls(
  name: string,
  props: readonly ComponentProp[],
  defaults: PlaygroundDefaults = {},
): DemoControl[] {
  const skipped = skippedFor[name] ?? {};
  const controls: DemoControl[] = [];
  for (const prop of props) {
    if (prop.name in skippedEverywhere || prop.name in skipped) continue;
    if (deprecated(prop)) continue;
    const own = defaults[prop.name];
    // A required prop is adjustable only where the playground gives it a value to start from.
    if (prop.required && own === undefined) continue;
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
    if (isIconSlot(prop)) {
      const initial = typeof own === "string" ? own : "none";
      if (!previewIcons.some((icon) => icon.value === initial)) continue;
      controls.push({
        prop: prop.name,
        label: labelOf(prop.name),
        control: "select",
        default: initial,
        options: previewIcons.map((icon) => ({ ...icon })),
        appearance: "select",
        icon: true,
      });
      continue;
    }
    // Words the playground starts a prop with make it a text prop too, such as an avatar's name.
    if (isTextProp(prop) || (typeof own === "string" && /^(?:string|ReactNode)$/.test(prop.type))) {
      const initial = typeof own === "string" ? own : (stringDefault(prop.default) ?? "");
      controls.push(textControl(prop.name, initial));
      continue;
    }
    if (isNumberProp(prop)) {
      const initial = typeof own === "number" ? own : numberDefault(prop.default);
      const control = initial === undefined ? undefined : numberControl(name, prop, initial);
      if (control) controls.push(control);
      continue;
    }
    const values = literalUnion(prop.type);
    const initial = typeof own === "string" ? own : stringDefault(prop.default);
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
  if (typeof defaults.children === "string" && !props.some((prop) => prop.name === "children")) {
    controls.push(textControl("children", defaults.children));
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
  defaults?: PlaygroundDefaults,
): ExampleControls | undefined {
  const controls = generatedControls(name, props, defaults);
  return controls.length > 0 ? { controls, caption: `<${pascal(name)}>` } : undefined;
}

/**
 * The props on a component's Props table that no control sets, in the table's order, then the
 * native event handlers it is used with: event handlers, refs, `render`, `asChild`, controlled
 * state, required data, elements and the props skipped above. The Props group names them under
 * "Not adjustable here", so every prop is either a control or named there.
 */
export function notAdjustable(
  name: string,
  props: readonly ComponentProp[],
  controls: readonly Pick<DemoControl, "prop">[],
): string[] {
  const set = new Set(controls.map((control) => control.prop));
  return [
    ...props.filter((prop) => !set.has(prop.name)).map((prop) => prop.name),
    ...(nativeHandlers[name] ?? []).filter((handler) => !set.has(handler)),
  ];
}
