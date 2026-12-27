import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  fieldFocusWithin,
  fieldSurface,
  invalidFieldWithin,
  overlayRadius,
  overlaySurface,
  touchTarget,
} from "../../system/control";
import { overlayEnter } from "../../system/motion";

export const comboboxStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    // The group draws the field, so the focus halo follows focus anywhere inside it.
    group: [
      "relative flex w-full min-w-0 cursor-text items-center text-foreground",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      fieldFocusWithin,
      "has-[[data-state-focus]]:border-ring has-[[data-state-focus]]:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]",
      invalidFieldWithin,
      "has-disabled:pointer-events-none has-disabled:opacity-(--opacity-disabled)",
      touchTarget,
    ],
    input:
      "min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-placeholder disabled:cursor-not-allowed",
    trigger: [
      "flex h-full shrink-0 cursor-pointer items-center justify-center ps-1 pe-3 text-muted-foreground outline-none [&_svg]:size-icon-sm",
      "pointer-coarse:h-auto pointer-coarse:min-w-touch-min pointer-coarse:self-stretch pointer-coarse:pe-1",
    ],
    chips: "flex min-w-0 flex-1 flex-wrap items-center gap-1 py-1",
    chip: [
      "flex h-6 max-w-full cursor-default items-center rounded-chip bg-muted px-2 font-medium text-foreground text-xs outline-none",
      "focus-visible:shadow-focus-ring data-highlighted:bg-muted-hover",
    ],
    // On the modal layer, so a list opened from a dialog, sheet or drawer stacks above it.
    positioner: "z-(--z-modal) outline-none",
    // Enters with a fade, growing from --overlay-enter-scale (94 %) and sliding --overlay-enter-y
    // (4 px) away from the trigger; it leaves with a plain fade.
    popup: [
      "flex w-(--anchor-width) max-w-(--available-width) flex-col overflow-hidden p-1 text-foreground text-sm outline-none",
      overlayRadius,
      overlaySurface,
      overlayEnter,
    ],
    list: "max-h-[min(var(--available-height),--spacing(72))] overflow-y-auto overscroll-contain outline-none data-empty:hidden data-[glide]:relative data-[glide]:isolate",
    item: [
      "relative flex w-full cursor-default select-none items-center gap-2 rounded-badge py-1.5 ps-8 pe-3 text-sm outline-none",
      "data-highlighted:bg-hover in-data-[glide]:data-highlighted:bg-transparent data-disabled:pointer-events-none data-disabled:text-faint-foreground",
      "[&_mark]:bg-transparent [&_mark]:font-semibold [&_mark]:text-foreground",
    ],
    indicator: "absolute start-2 flex size-icon-sm items-center justify-center [&_svg]:size-full",
    empty: "px-3 py-2 text-muted-foreground text-sm empty:hidden",
    status: "sr-only",
  },
  variants: {
    size: {
      sm: { group: "min-h-control-sm text-sm" },
      md: { group: "min-h-control text-sm" },
      lg: { group: "min-h-control-lg text-base" },
    },
    multiple: {
      true: { group: "flex-wrap gap-1 px-1.5", input: "h-6 min-w-10 px-1" },
      false: { input: "self-stretch px-3" },
    },
  },
  defaultVariants: { size: "md", multiple: false },
});

export interface ComboboxItem {
  value: string;
  label: string;
}

export interface ComboboxProps {
  /** Everything the person can pick from. */
  items: ComboboxItem[];
  /** The chosen value, or values when `multiple`. Use with `onValueChange` to control it. */
  value?: string | string[];
  /** The value chosen at first, when the combobox is not controlled. */
  defaultValue?: string | string[];
  onValueChange?: (value: string | string[]) => void;
  /** Picks several items, shown as chips. Backspace in the empty input removes the last one. */
  multiple?: boolean;
  /** Offers to add what was typed when no item has that label. */
  creatable?: boolean;
  /** Called with the typed label when the person adds a new item. */
  onCreate?: (label: string) => void;
  /**
   * Shown when nothing matches. In a string, `{query}` becomes the typed text:
   * `No countries match "{query}"`.
   */
  emptyMessage?: ReactNode;
  /** Whether an item matches the typed text. Defaults to a case-insensitive "contains". */
  filter?: (item: ComboboxItem, query: string) => boolean;
  /** Text in the input at first, such as a query to filter by. */
  defaultInputValue?: string;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Submits the value (or one entry per value) with a form under this name. */
  name?: string;
  form?: string;
  /** The input's id, for a `<label htmlFor>`. */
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
  /** Data attributes go to the input. */
  [dataAttribute: `data-${string}`]: string | undefined;
}
