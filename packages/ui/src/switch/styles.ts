import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, focusRing, touchHitArea, touchTarget } from "../../system/control";
import { indicatorTiming } from "../../system/motion";

export const switchStyles = tv({
  slots: {
    field: ["group/field inline-flex cursor-pointer select-none items-center gap-3", touchTarget],
    root: [
      "group/switch relative inline-flex shrink-0 cursor-pointer items-center rounded-full p-0.5",
      "bg-switch-off aria-checked:bg-primary",
      "transition-colors duration-(--duration-fast) ease-standard",
      focusRing,
      disabledControl,
      touchHitArea,
    ],
    thumb: [
      "pointer-events-none block rounded-full bg-surface shadow-segment dark:bg-foreground",
      "group-aria-checked/switch:bg-primary-foreground",
      // Slides across over --indicator-duration with --indicator-ease, and while pressed widens to
      // --switch-thumb-stretch (1, none, by default) towards where it goes; with reduced motion it
      // moves at once and keeps its size.
      "transition-transform motion-reduce:transition-none",
      indicatorTiming,
      "origin-left group-aria-checked/switch:origin-right rtl:origin-right rtl:group-aria-checked/switch:origin-left",
      "motion-safe:group-active/switch:[scale:var(--switch-thumb-stretch,1)_1]",
    ],
    text: "flex min-w-0 flex-col group-data-disabled/field:opacity-(--opacity-disabled)",
    label: "font-medium text-foreground text-sm",
    description: "text-muted-foreground text-xs",
  },
  variants: {
    size: {
      sm: {
        root: "h-4 w-7",
        thumb:
          "size-3 group-aria-checked/switch:translate-x-3 rtl:group-aria-checked/switch:-translate-x-3",
      },
      md: {
        root: "h-5 w-9",
        thumb:
          "size-4 group-aria-checked/switch:translate-x-4 rtl:group-aria-checked/switch:-translate-x-4",
      },
    },
    described: {
      true: { field: "flex w-full flex-row-reverse justify-between" },
      false: {},
    },
  },
  defaultVariants: { size: "md", described: false },
});

export interface SwitchProps
  extends Omit<
    HTMLAttributes<HTMLElement>,
    "onChange" | "defaultChecked" | "defaultValue" | "children" | "color"
  > {
  /** Whether the switch is on. Leave it out (or use `defaultChecked`) for an uncontrolled switch. */
  checked?: boolean;
  defaultChecked?: boolean;
  /** Runs as soon as the switch turns on or off: the change applies right away, with no save step. */
  onCheckedChange?: (checked: boolean) => void;
  /** sm is 28 × 16 px, md is 36 × 20 px. */
  size?: "sm" | "md";
  /** The visible label. It names the switch, and clicking it toggles the switch. */
  label?: ReactNode;
  /** A line under the label. The switch then sits at the end of the row. */
  description?: ReactNode;
  disabled?: boolean;
  required?: boolean;
  /** Submits the switch with its form under this name. */
  name?: string;
  /** The value submitted while the switch is on. */
  value?: string;
}
