import { tv } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  fieldFocus,
  fieldSurface,
  invalidField,
  touchTarget,
} from "../../system/control";

export const timeZoneSelectStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    trigger: [
      "flex w-full min-w-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap px-3 text-start text-foreground",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      "data-popup-open:border-ring",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
    ],
    globe: "flex size-icon-sm shrink-0 text-muted-foreground [&_svg]:size-full",
    value: "min-w-0 flex-1 truncate data-placeholder:text-placeholder",
    meta: "shrink-0 text-muted-foreground text-xs tabular-nums",
    chevron: "flex size-icon-sm shrink-0 text-muted-foreground [&_svg]:size-full",
    search: [
      "mb-1 flex h-control items-center gap-2 rounded-control border border-input px-2.5",
      "focus-within:border-ring focus-within:shadow-[shadow:var(--field-focus-halo,var(--focus-halo))]",
    ],
    searchIcon: "flex size-icon-sm shrink-0 text-muted-foreground [&_svg]:size-full",
    input:
      "h-full min-w-0 flex-1 bg-transparent text-foreground text-sm outline-none placeholder:text-placeholder",
    option: "flex min-w-0 flex-1 flex-col",
    label: "truncate",
    offset: "ms-1.5 text-muted-foreground",
    detected: "text-muted-foreground text-xs",
    time: "ms-auto shrink-0 ps-3 text-muted-foreground tabular-nums",
    separator: "my-1 h-px bg-border",
  },
  variants: {
    size: {
      sm: { trigger: [controlHeight.sm, "text-sm"] },
      md: { trigger: [controlHeight.md, "text-sm"] },
      lg: { trigger: [controlHeight.lg, "text-base"] },
    },
  },
  defaultVariants: { size: "md" },
});

export interface TimeZoneSelectProps {
  /** The chosen IANA zone, such as "Asia/Kolkata". Use with `onValueChange` to control it. */
  value?: string;
  /** The zone chosen at first, when the select is not controlled. */
  defaultValue?: string;
  onValueChange?: (zone: string) => void;
  /** Shows the current time in each zone and in the trigger. */
  showCurrentTime?: boolean;
  /** Text in the search box at first, such as a city to look for. */
  defaultInputValue?: string;
  /** Shown in the trigger until a zone is chosen. */
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  /** Marks the select invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Submits the zone with a form under this name. */
  name?: string;
  /** The trigger's id, for a `<label htmlFor>`. */
  id?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the popup renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the root. */
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Data attributes go to the trigger. */
  [dataAttribute: `data-${string}`]: string | undefined;
}
