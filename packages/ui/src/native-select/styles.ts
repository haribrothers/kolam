import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  fieldFocus,
  invalidField,
  touchTarget,
} from "../../system/control";

export const nativeSelectStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    control: "relative flex min-w-0 items-center",
    select: [
      "peer w-full min-w-0 cursor-pointer appearance-none truncate rounded-control border border-input bg-surface pr-9 pl-3 text-foreground",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      // An empty first option acts as the placeholder.
      "has-[option[value='']:checked]:text-placeholder [&_option]:text-foreground",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
    ],
    chevron:
      "pointer-events-none absolute right-3 flex size-icon-sm text-muted-foreground peer-disabled:opacity-(--opacity-disabled) [&_svg]:size-full",
    error: "caption flex items-center gap-1 text-danger-text [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { select: [controlHeight.sm, "text-sm"] },
      md: { select: [controlHeight.md, "text-sm"] },
      lg: { select: [controlHeight.lg, "text-base"] },
    },
  },
  defaultVariants: { size: "md" },
});

export interface NativeSelectProps extends Omit<ComponentProps<"select">, "size" | "multiple"> {
  size?: "sm" | "md" | "lg";
  /** Shows the invalid border and halo, and the error message when there is one. */
  invalid?: boolean;
  /** Shown under the select while invalid, and when a required select is submitted empty. */
  errorMessage?: ReactNode;
  /** `<option>` and `<optgroup>` elements. An option with `value=""` acts as the placeholder. */
  children?: ReactNode;
}
