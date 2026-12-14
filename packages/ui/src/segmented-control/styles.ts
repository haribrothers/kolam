import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, focusRing, touchTarget } from "../../system/control";

export const segmentedControlStyles = tv({
  slots: {
    root: "relative inline-flex w-fit items-center gap-0.5 rounded-control bg-muted p-0.5",
    // The highlight slides between options over --indicator-duration with --indicator-ease; it
    // jumps when reduced motion is on.
    indicator: [
      "pointer-events-none absolute top-0.5 bottom-0.5 left-0 rounded-badge bg-segment shadow-[shadow:var(--segmented-control-shadow,var(--shadow-segment))]",
      "opacity-0 data-[ready]:opacity-100",
      "data-[animate]:motion-safe:transition-[translate,width] data-[animate]:motion-safe:duration-[var(--indicator-duration,var(--duration-base))] data-[animate]:motion-safe:ease-[var(--indicator-ease,var(--ease-standard))]",
    ],
    option: [
      "relative inline-flex cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-badge px-3 font-[number:var(--segmented-control-weight,var(--weight-control,500))] text-muted-foreground text-sm",
      "transition-colors duration-(--duration-fast) ease-standard hover:text-foreground aria-checked:text-foreground",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      focusRing,
      disabledControl,
      touchTarget,
    ],
  },
  variants: {
    size: {
      sm: { option: "h-chip px-2.5" },
      md: { option: "h-control-sm" },
    },
    fullWidth: {
      true: { root: "flex w-full", option: "min-w-0 flex-1 basis-0" },
      false: {},
    },
  },
  defaultVariants: { size: "md", fullWidth: false },
});

export interface SegmentedControlOption {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps
  extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "children" | "dir"> {
  /** Two to five options. */
  options: SegmentedControlOption[];
  /** The selected option, when you control it. */
  value?: string;
  /** The option selected at first; the first enabled option when left out. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** sm: 28 px options; md: 32 px. */
  size?: "sm" | "md";
  /** Fills the container, splitting the width equally between the options. */
  fullWidth?: boolean;
  /** Names the set of options for assistive technology, such as "Calendar range". */
  "aria-label"?: string;
  name?: string;
  disabled?: boolean;
}
