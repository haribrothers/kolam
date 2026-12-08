import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  fieldFocus,
  focusRing,
  invalidField,
  touchHitArea,
  touchTarget,
} from "../../system/control";

export const inputStyles = tv({
  slots: {
    root: "relative flex w-full items-center",
    input: [
      "peer w-full min-w-0 rounded-[var(--field-radius,var(--radius-control))] [border-width:var(--field-border-width,var(--border-width-control,1px))] [border-color:var(--field-border-color,var(--border-color-control,var(--input)))] [background-color:var(--field-bg,var(--surface))] shadow-[var(--field-shadow,0_0_#0000)] px-3 text-foreground text-sm",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      "placeholder:text-placeholder hover:border-input-hover",
      "disabled:cursor-not-allowed disabled:bg-muted",
      "[&::-webkit-search-cancel-button]:appearance-none",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
    ],
    start:
      "pointer-events-none absolute inset-y-0 start-0 flex items-center ps-3 text-muted-foreground peer-disabled:opacity-(--opacity-disabled) [&_svg]:size-icon-md",
    end: "absolute inset-y-0 end-0 flex items-center gap-1 pe-1.5 text-muted-foreground peer-disabled:pointer-events-none peer-disabled:opacity-(--opacity-disabled) [&_svg]:size-icon-md",
    button: [
      "relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      touchHitArea,
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "[&_svg]:size-icon-md",
      focusRing,
    ],
  },
  variants: {
    size: {
      sm: { input: controlHeight.sm, button: "size-6" },
      md: { input: controlHeight.md },
      lg: { input: `${controlHeight.lg} text-base` },
    },
    hasStart: {
      true: { input: "ps-9" },
      false: {},
    },
    hasEnd: {
      true: { input: "pe-9" },
      false: {},
    },
  },
  defaultVariants: { size: "md", hasStart: false, hasEnd: false },
});

export interface InputProps extends Omit<ComponentProps<"input">, "size"> {
  /** sm 32 px, md follows the density (38 px by default), lg 44 px. */
  size?: "sm" | "md" | "lg";
  /** Marks the value as invalid: aria-invalid, the danger border and the invalid halo. */
  invalid?: boolean;
  /** An icon or text inside the start of the field, such as a search icon. */
  start?: ReactNode;
  /** Content inside the end of the field, such as a keyboard hint or a unit. */
  end?: ReactNode;
  /** Shows a Clear button while there is a value. */
  clearable?: boolean;
}
