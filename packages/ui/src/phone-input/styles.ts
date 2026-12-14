import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  fieldFocusWithin,
  fieldSurface,
  focusRing,
  overlayRadius,
  overlaySurface,
  touchTarget,
} from "../../system/control";

export const phoneInputStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-1.5",
    field: [
      "flex w-full items-stretch overflow-hidden text-foreground text-sm",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      "hover:border-input-hover",
      fieldFocusWithin,
      touchTarget,
      "has-[[data-popup-open]]:border-ring has-[[data-popup-open]]:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]",
      "has-[[aria-invalid=true]]:border-danger has-[[aria-invalid=true]]:[--tw-ring-shadow:var(--field-invalid-halo,var(--invalid-halo))]",
      "has-[input:disabled]:pointer-events-none has-[input:disabled]:opacity-(--opacity-disabled)",
    ],
    trigger: [
      "inline-flex shrink-0 cursor-pointer select-none items-center gap-1.5 border-input border-e bg-transparent ps-3 pe-2",
      "hover:bg-hover data-popup-open:bg-hover",
      "focus-visible:bg-hover",
      focusRing,
      "focus-visible:shadow-none",
      // The field around it already dims when disabled; a second opacity would halve it again.
      "disabled:pointer-events-none",
    ],
    prefix: "inline-flex shrink-0 select-none items-center gap-1.5 border-input border-e ps-3 pe-3",
    code: "font-mono font-semibold text-xs",
    // A dialling code reads left to right in every language, so "+91" never turns into "91+".
    dial: "text-foreground [direction:ltr] [unicode-bidi:isolate]",
    chevron: "size-icon-sm shrink-0 text-muted-foreground",
    input: [
      "min-w-0 flex-1 bg-transparent px-3 tabular-nums outline-none",
      "placeholder:text-placeholder disabled:cursor-not-allowed",
    ],
    error:
      "flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-icon-sm [&_svg]:shrink-0",
    popup: [
      "w-64 max-w-(--available-width) origin-(--transform-origin) overflow-hidden text-foreground",
      overlayRadius,
      overlaySurface,
      // Fades and grows from 95 %; with reduced motion only the fade is left.
      "transition-[opacity,scale] duration-(--duration-fast) ease-standard",
      "data-ending-style:opacity-0 data-starting-style:opacity-0",
      "motion-safe:data-ending-style:scale-95 motion-safe:data-starting-style:scale-95",
    ],
    searchRow: "flex items-center gap-2 border-border border-b px-3 text-muted-foreground",
    search: [
      "h-control min-w-0 flex-1 bg-transparent text-foreground text-sm outline-none",
      "placeholder:text-placeholder",
    ],
    list: "relative max-h-60 overflow-y-auto overscroll-contain p-1 empty:p-0",
    item: [
      "grid cursor-default select-none grid-cols-[1rem_1fr] items-center gap-2 rounded-badge px-2 py-1.5 text-sm outline-none",
      "data-highlighted:bg-hover",
    ],
    itemDial: "text-muted-foreground [direction:ltr] [unicode-bidi:isolate]",
    empty: "px-3 py-4 text-muted-foreground text-sm empty:hidden",
  },
  variants: {
    size: {
      sm: { field: controlHeight.sm },
      md: { field: controlHeight.md },
      lg: { field: controlHeight.lg },
    },
  },
  defaultVariants: { size: "md" },
});

export interface PhoneInputProps
  extends Omit<
    ComponentProps<"input">,
    "value" | "defaultValue" | "onChange" | "size" | "type" | "children"
  > {
  /** The number in E.164, such as "+919876543210". Use with `onValueChange` to control it. */
  value?: string;
  /** The starting number in E.164 when the value is not controlled. */
  defaultValue?: string;
  /** Called with the number in E.164 ("" when the field is empty) as the person types. */
  onValueChange?: (e164: string) => void;
  /** ISO 3166 code of the country picked at first, such as "IN". Defaults to "US". */
  defaultCountry?: string;
  /** ISO codes of the countries to offer. One country fixes it and hides the country select. */
  countries?: string[];
  size?: "sm" | "md" | "lg";
  /** A message to show instead of the built-in length check, such as one from the server. */
  error?: string;
  /** Where the country list renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Opens the country list on first render. */
  defaultOpen?: boolean;
  className?: string;
}
