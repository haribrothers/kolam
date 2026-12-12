import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const fieldStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    label: "",
    control: "flex min-w-0 flex-col gap-1.5",
    float: "",
    meta: "flex items-start justify-between gap-3",
    description: "text-muted-foreground text-xs leading-4",
    counter: "ms-auto shrink-0 text-muted-foreground text-xs tabular-nums leading-4",
    error:
      "flex items-center gap-1 text-danger-text text-xs leading-4 [&_svg]:size-icon-sm [&_svg]:shrink-0",
  },
  variants: {
    labelPlacement: {
      above: {},
      // Label on the left from 640 px; stacked below that.
      side: {
        root: "sm:grid sm:grid-cols-[minmax(0,10rem)_minmax(0,1fr)] sm:items-start sm:gap-x-4",
        // One line as tall as the control, so the label text centres on it.
        label: "sm:leading-(--control-h)",
      },
      // The label sits inside the control where a placeholder would be, and rises to the top
      // inside the border, at 80 %, once the control has focus or a value. The control grows by
      // 1rem to make room: the heights are read at the root and handed to the control's box, so
      // every look keeps its own corners, border and fill.
      floating: {
        root: "[--field-float-h-lg:calc(var(--control-h-lg)+1rem)] [--field-float-h-sm:calc(var(--control-h-sm)+1rem)] [--field-float-h:calc(var(--control-h)+1rem)]",
        float: [
          "group/float relative [--control-h-lg:var(--field-float-h-lg)] [--control-h-sm:var(--field-float-h-sm)] [--control-h:var(--field-float-h)] [--control-lg:var(--field-float-h-lg)] [--control-sm:var(--field-float-h-sm)]",
          // The control's text sits below the risen label: one line of text 1rem lower, a
          // textarea's first line and a row of tags or chips 1.25rem lower.
          "[&_[data-slot=select-trigger]]:pt-4 [&_input]:pt-4 [&_select]:pt-4 [&_textarea]:pt-6",
          "[&_:is([data-slot=tags-input-group],[data-slot=combobox-chips])_input]:pt-0",
          "[&_[data-slot=combobox-chips]]:pt-5 [&_[data-slot=tags-input-group]]:pt-5",
          // A textarea's label rests on its first line; a tags field's in the middle of its first
          // row, above any counter. Anything else rests in the middle of the box.
          "has-[textarea]:[--field-float-rest:1.5625rem]",
          "has-[[data-slot=tags-input-group]]:[--field-float-rest:calc(var(--field-float-h)/2-0.625rem)]",
          "has-[[data-slot=tags-input-group][data-size=sm]]:[--field-float-rest:calc(var(--field-float-h-sm)/2-0.625rem)]",
          // Placeholders show only while the control has focus: the label stands in for them.
          "[&_input::placeholder]:text-transparent [&_input:focus::placeholder]:text-placeholder",
          "[&_textarea::placeholder]:text-transparent [&_textarea:focus::placeholder]:text-placeholder",
          "[&_[data-slot=select-trigger][data-placeholder]:not(:focus)]:text-transparent [&_[data-slot=select-trigger]:not(:focus)_[data-placeholder]]:text-transparent",
          "[&_select:not(:focus):has(option[value='']:checked)]:text-transparent",
        ],
        label: [
          // It starts after a leading adornment (an icon, a country button), which Field measures
          // into --field-float-start, or else at the control's padding.
          "pointer-events-none absolute start-[var(--field-float-start,0.75rem)] top-[var(--field-float-rest,calc(50%-0.625rem))] z-1 max-w-[calc(100%-var(--field-float-start,0.75rem)-0.75rem)] truncate font-normal text-muted-foreground text-sm",
          "origin-top-left rtl:origin-top-right",
          "transition-[top,scale,color] duration-(--duration-fast) ease-enter motion-reduce:transition-none",
          "group-focus-within/float:top-1.5 group-focus-within/float:scale-80 group-focus-within/float:text-accent-text",
          "group-data-filled/float:top-1.5 group-data-filled/float:scale-80",
          // A text input or textarea with a value. Hidden inputs (a Select keeps one for forms)
          // never count.
          "group-has-[input:not([type=hidden]):not([aria-hidden=true]):not(:placeholder-shown)]/float:top-1.5 group-has-[input:not([type=hidden]):not([aria-hidden=true]):not(:placeholder-shown)]/float:scale-80",
          "group-has-[textarea:not(:placeholder-shown)]/float:top-1.5 group-has-[textarea:not(:placeholder-shown)]/float:scale-80",
          // A Select trigger marks itself data-placeholder until a value is chosen; a native
          // select has a value once an option other than the empty placeholder is picked.
          "group-has-[[data-slot=select-trigger]:not([data-placeholder])]/float:top-1.5 group-has-[[data-slot=select-trigger]:not([data-placeholder])]/float:scale-80",
          "group-has-[select:not([aria-hidden=true])_option:checked:not([value=''])]/float:top-1.5 group-has-[select:not([aria-hidden=true])_option:checked:not([value=''])]/float:scale-80",
          // A tag or a chosen chip: the row sits below the risen label.
          "group-has-[[data-slot=tag]]/float:top-1.5 group-has-[[data-slot=tag]]/float:scale-80",
          "group-has-[[data-slot=combobox-chip]]/float:top-1.5 group-has-[[data-slot=combobox-chip]]/float:scale-80",
        ],
      },
    },
    invalid: {
      true: {},
      false: {},
    },
  },
  compoundVariants: [
    {
      labelPlacement: "floating",
      invalid: true,
      class: { label: "text-danger-text group-focus-within/float:text-danger-text" },
    },
  ],
  defaultVariants: { labelPlacement: "above", invalid: false },
});

/** Where a Field's label goes. */
export type FieldLabelPlacement = "above" | "floating" | "side";

/** The placement a Field uses: `labelPlacement` wins, then `orientation`, then above. */
export function resolveLabelPlacement(
  labelPlacement: FieldLabelPlacement | undefined,
  orientation: "vertical" | "horizontal" | undefined,
): FieldLabelPlacement {
  if (labelPlacement) return labelPlacement;
  return orientation === "horizontal" ? "side" : "above";
}

/**
 * The controls a floating label can't sit inside: choices drawn as marks, and sliders, with no
 * box for text. Field puts the label above them instead.
 */
export const notSingleLine =
  'input[type="checkbox"], input[type="radio"], input[type="range"], [role="checkbox"], [role="switch"], [role="radiogroup"], [role="slider"]';

/** The element whose text a floating label lines up with: the first text entry or trigger. */
const floatAnchor =
  'input:not([type="hidden"]):not([aria-hidden="true"]), textarea, select:not([aria-hidden="true"]), [data-slot="select-trigger"]';

/**
 * Rows of tags or chips with an input at the end: a floating label lines up with the row, not the
 * input, and the input's text is not the value.
 */
export const inRow = '[data-slot="tags-input-group"], [data-slot="combobox-chips"]';

/**
 * Where a floating label starts, in px from the box's start edge, when a leading adornment (an
 * icon, a text addon, a country button) pushes the control's text along; undefined when the text
 * starts at the control's own padding and the label keeps its place there.
 */
export function floatStart(box: HTMLElement): number | undefined {
  const anchor = box.querySelector<HTMLElement>(floatAnchor);
  if (!anchor || anchor.closest(inRow)) return undefined;
  const outer = box.getBoundingClientRect();
  const inner = anchor.getBoundingClientRect();
  const style = getComputedStyle(anchor);
  const offset =
    getComputedStyle(box).direction === "rtl"
      ? outer.right - inner.right + (Number.parseFloat(style.paddingRight) || 0)
      : inner.left - outer.left + (Number.parseFloat(style.paddingLeft) || 0);
  // The control's own padding is 12 px; anything well past it is an adornment.
  return Number.isFinite(offset) && offset > 20 ? Math.round(offset) : undefined;
}

/**
 * Keeps a floating label's start after the control's leading adornment as the box or the
 * adornment changes size, such as another country's code. Returns the cleanup.
 */
export function trackFloatStart(box: HTMLElement): () => void {
  const place = () => {
    const start = floatStart(box);
    if (start === undefined) box.style.removeProperty("--field-float-start");
    else box.style.setProperty("--field-float-start", `${start}px`);
  };
  place();
  if (typeof ResizeObserver === "undefined") return () => {};
  const observer = new ResizeObserver(place);
  observer.observe(box);
  const anchor = box.querySelector<HTMLElement>(floatAnchor);
  if (anchor) observer.observe(anchor);
  return () => {
    observer.disconnect();
    box.style.removeProperty("--field-float-start");
  };
}

/** True when a control's value, as its props give it, is filled in. */
export function hasValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  return String(value) !== "";
}

export interface FieldProps extends Omit<ComponentProps<"div">, "children"> {
  /** Names the control. */
  label: ReactNode;
  /** Help text below the control, linked with aria-describedby. */
  description?: ReactNode;
  /**
   * The error to show. It appears once the person has left the field (or submitted the form), not
   * while they type, and sets aria-invalid on the control.
   */
  error?: ReactNode;
  /** Marks the label with an asterisk and the control with aria-required. */
  required?: boolean;
  /**
   * Where the label goes: above the control, floating inside it (rising to its top edge on focus
   * or value; text, select and tags controls, not checkboxes, switches, radios or sliders) or
   * beside it from 640 px.
   */
  labelPlacement?: FieldLabelPlacement;
  /** @deprecated Use labelPlacement: `horizontal` is `side`, `vertical` is `above`. */
  orientation?: "vertical" | "horizontal";
  /** One control, such as an Input. A maxLength on it adds a character counter. */
  children?: ReactNode;
}

/** The props Field sets on its control. */
export interface FieldControlProps {
  id?: string;
  disabled?: boolean;
  maxLength?: number;
  placeholder?: string;
  value?: unknown;
  defaultValue?: unknown;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
  "aria-required"?: boolean | "true" | "false";
}
