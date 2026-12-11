import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  disabledControl,
  focusRing,
  invalidControl,
  touchHitArea,
  touchTarget,
} from "../../system/control";

export const checkboxStyles = tv({
  slots: {
    field: [
      "group/field inline-flex cursor-pointer select-none items-start gap-2.5",
      touchTarget,
      "pointer-coarse:py-3",
    ],
    root: [
      "group/checkbox peer relative mt-px inline-flex size-4.5 shrink-0 cursor-pointer items-center justify-center",
      "rounded-xs border-[length:var(--checkbox-border-width,var(--border-width-control,1px))] border-[color:var(--checkbox-border-color,var(--border-color-control,var(--input)))] bg-surface text-primary-foreground hover:border-input-hover",
      "aria-checked:border-primary aria-checked:bg-primary aria-[checked=mixed]:border-primary aria-[checked=mixed]:bg-primary",
      "transition-colors duration-(--duration-fast) ease-standard",
      focusRing,
      invalidControl,
      disabledControl,
      touchHitArea,
      // Boxes in neighbouring table rows line up, so their touch areas never overlap.
      "pointer-coarse:align-middle",
    ],
    indicator: "flex items-center justify-center [&_svg]:size-3.5",
    // The tick draws on over --check-draw-duration (--duration-fast; 0ms shows it at once); with
    // reduced motion it fades in at --duration-fast instead. The dash is 25 units, longer than any
    // pack's tick on its 24-unit grid, so the whole line draws; filled ticks simply appear.
    check: [
      "hidden group-aria-checked/checkbox:block",
      "[&_path]:[stroke-dasharray:25] [&_path]:transition-[stroke-dashoffset] [&_path]:duration-[var(--check-draw-duration,var(--duration-fast))] [&_path]:ease-enter",
      "motion-safe:[&_path]:starting:[stroke-dashoffset:25]",
      "motion-reduce:[&_path]:transition-opacity motion-reduce:[&_path]:duration-(--duration-fast) motion-reduce:[&_path]:starting:opacity-0",
    ],
    dash: "hidden group-aria-[checked=mixed]/checkbox:block",
    text: "flex min-w-0 flex-col gap-0.5 group-data-disabled/field:opacity-(--opacity-disabled)",
    label: "text-foreground text-sm leading-5",
    description: "text-muted-foreground text-xs",
    error:
      "mt-1.5 flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    variant: {
      default: {},
      card: {
        field: [
          "flex min-h-touch-min w-full rounded-control border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface p-3",
          "hover:bg-hover has-aria-checked:border-primary has-aria-[checked=mixed]:border-primary",
          "transition-colors duration-(--duration-fast) ease-standard",
        ],
        label: "font-medium",
      },
    },
  },
  defaultVariants: { variant: "default" },
});

export interface CheckboxProps
  extends Omit<
    HTMLAttributes<HTMLElement>,
    "onChange" | "defaultChecked" | "defaultValue" | "children" | "color"
  > {
  /** Ticked, unticked, or "indeterminate" for a parent row whose children are only partly ticked. */
  checked?: boolean | "indeterminate";
  defaultChecked?: boolean;
  /** Runs with the new state. Clicking an indeterminate box ticks it. */
  onCheckedChange?: (checked: boolean) => void;
  /** Marks the box invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  /** An error under the box, such as "Accept to continue". It also marks the box invalid. */
  error?: ReactNode;
  /** The visible label. It names the checkbox, and clicking it toggles the box. */
  label?: ReactNode;
  /** A line under the label. */
  description?: ReactNode;
  /** `card` makes the whole bordered row clickable, at least 44 px tall. */
  variant?: "default" | "card";
  disabled?: boolean;
  required?: boolean;
  /** Submits the checkbox with its form under this name. */
  name?: string;
  /** The value submitted while the box is ticked. */
  value?: string;
}
