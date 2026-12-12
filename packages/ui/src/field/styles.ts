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
          "group/float relative [--control-h-lg:var(--field-float-h-lg)] [--control-h-sm:var(--field-float-h-sm)] [--control-h:var(--field-float-h)]",
          // The control's text sits below the risen label; its placeholder shows only while focused.
          "[&_[data-slot=select-trigger]]:pt-4 [&_input]:pt-4",
          "[&_input::placeholder]:text-transparent [&_input:focus::placeholder]:text-placeholder",
        ],
        label: [
          "pointer-events-none absolute start-3 top-[calc(50%-0.625rem)] z-1 max-w-[calc(100%-1.5rem)] truncate font-normal text-muted-foreground text-sm",
          "origin-top-left rtl:origin-top-right",
          "transition-[top,scale,color] duration-(--duration-fast) ease-enter motion-reduce:transition-none",
          "group-focus-within/float:top-1.5 group-focus-within/float:scale-80 group-focus-within/float:text-accent-text",
          "group-data-filled/float:top-1.5 group-data-filled/float:scale-80",
          // A text input with a value. Hidden inputs (a Select keeps one for forms) never count.
          "group-has-[input:not([aria-hidden=true]):not(:placeholder-shown)]/float:top-1.5 group-has-[input:not([aria-hidden=true]):not(:placeholder-shown)]/float:scale-80",
          // A Select trigger marks itself data-placeholder until a value is chosen.
          "group-has-[[data-slot=select-trigger]:not([data-placeholder])]/float:top-1.5 group-has-[[data-slot=select-trigger]:not([data-placeholder])]/float:scale-80",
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
 * The controls a floating label can't sit inside: anything but one line of text. Field puts the
 * label above them instead.
 */
export const notSingleLine =
  'textarea, input[type="checkbox"], input[type="radio"], [role="checkbox"], [role="switch"], [role="radiogroup"], [role="slider"]';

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
   * or value; one-line text controls only) or beside it from 640 px.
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
