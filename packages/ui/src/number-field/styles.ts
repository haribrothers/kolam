import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  fieldFocusWithin,
  focusRing,
  touchHitArea,
  touchTarget,
} from "../../system/control";

export const numberFieldStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-1.5",
    label: "w-fit font-medium text-foreground text-sm",
    scrub: "w-fit cursor-ew-resize select-none",
    group: [
      "flex w-full min-w-0 items-center gap-1 rounded-control border border-input bg-surface pe-1.5 text-foreground text-sm",
      "hover:border-input-hover",
      fieldFocusWithin,
      "has-aria-invalid:border-danger has-aria-invalid:shadow-invalid-halo",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      touchTarget,
    ],
    input: "h-full min-w-0 flex-1 bg-transparent ps-3 tabular-nums outline-none",
    unit: "flex h-full flex-1 cursor-text items-center ps-1 text-muted-foreground",
    button: [
      "relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-xs bg-muted text-foreground",
      "pointer-coarse:w-touch-min",
      touchHitArea,
      "hover:bg-muted-hover [&_svg]:size-icon-sm",
      "disabled:cursor-default disabled:bg-transparent disabled:text-faint-foreground",
      "transition-colors duration-(--duration-fast) ease-standard",
      focusRing,
    ],
    error: "flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { group: controlHeight.sm, button: "size-5" },
      md: { group: controlHeight.md },
      lg: { group: `${controlHeight.lg} text-base`, button: "size-7" },
    },
    unit: {
      true: { input: "flex-none field-sizing-content" },
      false: {},
    },
  },
  defaultVariants: { size: "md", unit: false },
});

export interface NumberFieldProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "color" | "dir"> {
  /** The number, or null when the field is empty. Leave it out for an uncontrolled field. */
  value?: number;
  defaultValue?: number;
  /** Runs with the new number, or null when the field is cleared. */
  onValueChange?: (value: number | null) => void;
  min?: number;
  max?: number;
  /** Up/Down move one step, Shift + Up/Down ten steps, Page Up/Down a hundred steps. */
  step?: number;
  /** A unit shown after the number, such as "px". */
  unit?: string;
  /** How the number shows once the field loses focus, through Intl.NumberFormat. */
  format?: Intl.NumberFormatOptions;
  /** Height: sm 32 px, md follows the density, lg 44 px. */
  size?: "sm" | "md" | "lg";
  /** A visible label above the field. */
  label?: ReactNode;
  /** Lets people drag the label sideways to change the value. Needs `label`. */
  scrub?: boolean;
  /** Marks the field invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  /** An error under the field, such as "Up to 100 seats". It also marks the field invalid. */
  error?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  /** Submits the number with its form under this name. */
  name?: string;
  placeholder?: string;
  /** The input's id; a `<label htmlFor>` can point at it. */
  id?: string;
}
