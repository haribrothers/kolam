import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import {
  disabledControl,
  fieldFocus,
  fieldSurface,
  invalidField,
  overlayRadius,
  overlaySurface,
  touchTarget,
} from "../../system/control";
import { overlayEnter } from "../../system/motion";

export const autocompleteStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    group: "relative flex w-full min-w-0 items-center",
    icon: "pointer-events-none absolute start-3 flex size-icon-sm text-muted-foreground [&_svg]:size-full",
    input: [
      "w-full min-w-0 ps-9 pe-3 text-foreground placeholder:text-placeholder",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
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
    list: "max-h-[min(var(--available-height),--spacing(72))] overflow-y-auto overscroll-contain outline-none data-empty:hidden",
    item: [
      "flex w-full cursor-default select-none items-center gap-2 rounded-badge px-2 py-1.5 text-sm outline-none",
      "data-highlighted:bg-hover data-disabled:pointer-events-none data-disabled:text-faint-foreground",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
    ],
    status: "empty:hidden",
    loading:
      "flex items-center gap-2 px-2 py-1.5 text-muted-foreground text-sm [&_svg]:size-icon-sm [&_svg]:shrink-0",
  },
  variants: {
    size: {
      sm: { input: "h-control-sm text-sm" },
      md: { input: "h-control text-sm" },
      lg: { input: "h-control-lg text-base" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface AutocompleteProps {
  /** The text in the input. Any text is a valid answer, not only a suggestion. */
  value?: string;
  /** The text at first, when the autocomplete is not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /**
   * Returns the suggestions for the typed text. While a returned promise is pending, a
   * "Searching…" row shows; an answer for older text is ignored.
   */
  getSuggestions: (query: string) => string[] | Promise<string[]>;
  /** Shown while suggestions load. */
  loadingMessage?: ReactNode;
  /** An icon before each suggestion. */
  suggestionIcon?: ReactNode;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
  /** Submits the text with a form under this name. */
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
