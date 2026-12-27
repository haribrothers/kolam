import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  disabledControl,
  focusRing,
  invalidControl,
  touchHitArea,
  touchTarget,
} from "../../system/control";
import { readMs, readSpring, springEasing, springReduced } from "../../system/spring";

export const radioGroupStyles = tv({
  base: "flex gap-3",
  variants: {
    orientation: {
      vertical: "flex-col",
      horizontal: "flex-row flex-wrap",
    },
    variant: {
      default: "",
      cards: "gap-2",
    },
  },
  compoundVariants: [{ orientation: "vertical", variant: "cards", class: "items-stretch" }],
  defaultVariants: { orientation: "vertical", variant: "default" },
});

export const radioItemStyles = tv({
  slots: {
    field: [
      "group/field inline-flex cursor-pointer select-none items-start gap-2.5",
      touchTarget,
      "pointer-coarse:py-3",
    ],
    root: [
      "group/radio relative mt-px inline-flex size-4.5 shrink-0 cursor-pointer items-center justify-center",
      "rounded-full border-[length:var(--radio-group-border-width,var(--border-width-control,1px))] border-[color:var(--radio-group-border-color,var(--border-color-control,var(--input)))] bg-surface hover:border-input-hover",
      "aria-checked:border-primary aria-checked:bg-primary",
      "transition-colors duration-(--duration-fast) ease-standard",
      focusRing,
      invalidControl,
      disabledControl,
      touchHitArea,
    ],
    indicator: "block size-2 rounded-full bg-primary-foreground",
    text: "flex min-w-0 flex-col gap-0.5 group-data-disabled/field:opacity-(--opacity-disabled)",
    label: "text-foreground text-sm leading-5",
    description: "text-muted-foreground text-xs",
  },
  variants: {
    variant: {
      default: {},
      cards: {
        field: [
          "flex min-h-touch-min min-w-48 flex-1 rounded-control border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface p-3",
          "hover:bg-hover has-aria-checked:border-primary has-aria-checked:shadow-[shadow:var(--radio-group-checked-shadow,inset_0_0_0_1px_var(--primary))]",
          "transition-colors duration-(--duration-fast) ease-standard",
        ],
        label: "font-medium",
      },
    },
  },
  defaultVariants: { variant: "default" },
});

export interface RadioGroupProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "dir" | "color"> {
  /** The selected item's value. Leave it out (or use `defaultValue`) for an uncontrolled group. */
  value?: string;
  defaultValue?: string;
  /** Runs with the newly selected value; arrow keys select as they move. */
  onValueChange?: (value: string) => void;
  /** How the items line up. Arrow keys work in every direction either way. */
  orientation?: "vertical" | "horizontal";
  /** `cards` turns each item into a bordered card that is clickable all over. */
  variant?: "default" | "cards";
  disabled?: boolean;
  required?: boolean;
  /** Submits the selected value with its form under this name. */
  name?: string;
  children?: ReactNode;
}

export interface RadioGroupItemProps
  extends Omit<HTMLAttributes<HTMLElement>, "onChange" | "defaultValue" | "children" | "color"> {
  value: string;
  /** The visible label. It names the radio, and clicking it selects the item. */
  label?: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  disabled?: boolean;
}

/**
 * A ref for a radio's dot. When a radio is chosen its dot grows from --radio-pop-scale (1, none,
 * by default) with --spring-bouncy, so it overshoots a little and settles; with reduced motion it
 * fades in over --duration-fast instead. Only a radio the person chose pops, so a dot checked as
 * the page loads just shows.
 */
export function popRadioDot(dot: HTMLElement | null): void {
  const radio = dot?.parentElement;
  if (!dot || !radio || typeof dot.animate !== "function") return;
  if (!radio.contains(document.activeElement)) return;
  const from = Number.parseFloat(getComputedStyle(dot).getPropertyValue("--radio-pop-scale"));
  if (!Number.isFinite(from) || from >= 1) return;
  if (springReduced(dot)) {
    dot.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: readMs(dot, "--duration-fast", 120),
      easing: "ease-out",
    });
    return;
  }
  const spring = springEasing(readSpring(dot, "--spring-bouncy", [400, 18]));
  dot.animate([{ scale: from }, { scale: 1 }], spring);
}
