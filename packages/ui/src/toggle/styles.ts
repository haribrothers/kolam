import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { controlHeight, disabledControl, focusRing, touchTarget } from "../../system/control";
import { pressScale, pressTransition } from "../../system/motion";

export const toggleStyles = tv({
  base: [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-control font-[number:var(--toggle-weight,var(--weight-control,500))] text-foreground text-sm",
    // Colours change at --duration-fast; pressed, it scales to --press-scale (1, none, by default).
    pressTransition,
    pressScale,
    "[&_svg]:size-icon-md [&_svg]:shrink-0 [&_svg]:pointer-events-none",
    "hover:bg-hover aria-pressed:bg-muted aria-pressed:hover:bg-muted-hover",
    focusRing,
    disabledControl,
    touchTarget,
  ],
  variants: {
    variant: {
      default: "bg-transparent",
      outline:
        "border-[length:var(--toggle-border-width,var(--border-width-control,1px))] border-[color:var(--toggle-border-color,var(--border-color-control,var(--input)))] bg-surface",
    },
    size: {
      sm: `${controlHeight.sm} min-w-control-sm px-2`,
      md: `${controlHeight.md} min-w-control px-2.5`,
      lg: `${controlHeight.lg} min-w-control-lg px-3 text-base`,
    },
  },
  defaultVariants: { variant: "default", size: "md" },
});

export interface ToggleProps
  extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange"> {
  /** On or off, when you control it. */
  pressed?: boolean;
  /** On or off at first, when the toggle keeps its own state. */
  defaultPressed?: boolean;
  /** Called with the new state when the person switches it. */
  onPressedChange?: (pressed: boolean) => void;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
}
