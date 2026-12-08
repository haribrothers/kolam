import {
  Children,
  isValidElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useState,
} from "react";
import { tv } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  fieldFocus,
  invalidField,
  touchTarget,
} from "../../system/control";

export const selectStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    trigger: [
      "flex w-full min-w-0 cursor-pointer select-none items-center justify-between gap-2 whitespace-nowrap rounded-[var(--field-radius,var(--radius-control))] [border-width:var(--field-border-width,var(--border-width-control,1px))] [border-color:var(--field-border-color,var(--border-color-control,var(--input)))] [background-color:var(--field-bg,var(--surface))] shadow-[var(--field-shadow,0_0_#0000)] px-3 text-start text-foreground",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      "data-placeholder:text-placeholder data-popup-open:border-ring data-[state=open]:border-ring",
      "data-disabled:pointer-events-none data-disabled:opacity-(--opacity-disabled)",
      fieldFocus,
      invalidField,
      disabledControl,
      touchTarget,
    ],
    value: "min-w-0 flex-1 truncate text-start data-placeholder:text-placeholder",
    icon: "flex size-icon-sm shrink-0 text-muted-foreground [&_svg]:size-full",
    // Under 640 px the popup leaves its anchor and docks to the bottom of the screen as a drawer.
    // Popups share the modal layer: one opened from a dialog, sheet or drawer renders after it and
    // so stacks above it, while toasts and tooltips stay on top.
    positioner: [
      "z-(--z-modal) outline-none",
      "max-sm:fixed! max-sm:inset-x-0! max-sm:top-auto! max-sm:bottom-0! max-sm:transform-none!",
    ],
    popup: [
      "z-(--z-modal) flex flex-col overflow-hidden rounded-[var(--overlay-radius,var(--radius-overlay))] [border-width:var(--overlay-border-width,var(--border-width-surface,1px))] [border-color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] [background-color:var(--overlay-bg,var(--popover))] shadow-[var(--overlay-shadow,var(--shadow-overlay))] [backdrop-filter:var(--overlay-filter,none)] p-1 text-foreground text-sm outline-none",
      "max-sm:fixed! max-sm:inset-x-0! max-sm:top-auto! max-sm:bottom-0! max-sm:w-full! max-sm:min-w-0! max-sm:max-w-none! max-sm:max-h-[70vh]! max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-2 max-sm:pt-2 max-sm:pb-[max(--spacing(4),env(safe-area-inset-bottom))]",
      "max-sm:shadow-[0_0_0_100vmax_var(--scrim)]",
      "max-sm:before:mx-auto max-sm:before:mb-2 max-sm:before:block max-sm:before:h-1 max-sm:before:w-10 max-sm:before:shrink-0 max-sm:before:rounded-full max-sm:before:bg-border",
    ],
    list: "min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain outline-none",
    item: [
      "relative flex w-full cursor-default select-none items-center gap-2 rounded-badge py-1.5 ps-8 pe-3 text-sm outline-none",
      "data-highlighted:bg-hover data-disabled:pointer-events-none data-disabled:text-faint-foreground",
      "max-sm:min-h-touch-min",
    ],
    itemBody: "flex min-w-0 flex-col",
    itemDescription: "text-muted-foreground text-xs",
    indicator: "absolute start-2 flex size-icon-sm items-center justify-center [&_svg]:size-full",
    groupLabel: "px-2 pt-1.5 pb-1 text-muted-foreground text-xs",
    separator: "mx-2 my-1 h-px bg-border",
    error: "caption flex items-center gap-1 text-danger-text [&_svg]:size-3.5 [&_svg]:shrink-0",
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

export interface SelectProps {
  /** The chosen item's value. Use with `onValueChange` to control the select. */
  value?: string;
  /** The value chosen at first, when the select is not controlled. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Shown in the trigger until something is chosen. */
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  /** Shows the invalid border and halo, and the error message when there is one. */
  invalid?: boolean;
  /** Shown under the trigger while invalid, and when a required select is submitted empty. */
  errorMessage?: ReactNode;
  disabled?: boolean;
  /** A form can't be submitted until something is chosen. */
  required?: boolean;
  /** Submits the value with a form under this name. */
  name?: string;
  /** The id of the form that owns the select, when it sits outside it. */
  form?: string;
  /** The trigger's id, for a `<label htmlFor>`. */
  id?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Where the popup renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the root, which holds the trigger and the error message. */
  className?: string;
  /**
   * `SelectItem`, `SelectGroup` and `SelectSeparator` elements, directly or inside fragments. The
   * trigger reads the chosen item's label from them, so don't wrap items in another component.
   */
  children?: ReactNode;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Data attributes go to the trigger. */
  [dataAttribute: `data-${string}`]: string | undefined;
}

export interface SelectItemProps {
  value: string;
  /** The label, shown in the list and in the trigger once chosen. */
  children: ReactNode;
  /** A second, quieter line under the label. */
  description?: ReactNode;
  disabled?: boolean;
  className?: string;
}

export interface SelectGroupProps {
  /** The group's heading, shown above its items. */
  label: ReactNode;
  children: ReactNode;
  className?: string;
}

export interface SelectSeparatorProps {
  className?: string;
}

/** Reads the items out of a select's children: value to label, through groups and fragments. */
export function collectLabels(
  children: ReactNode,
  labels: Record<string, ReactNode> = {},
): Record<string, ReactNode> {
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const props = child.props as { value?: unknown; children?: ReactNode };
    if (typeof props.value === "string") labels[props.value] = props.children;
    else collectLabels(props.children, labels);
  });
  return labels;
}

/**
 * Turns a failed form check into the select's own error: the browser's bubble is replaced by the
 * error message, and the trigger takes focus. Returns whether the last check failed, and a reset
 * to call once a value is chosen.
 */
export function useFailedCheck(root: RefObject<HTMLElement | null>, trigger: string) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const onInvalid = (event: Event) => {
      event.preventDefault();
      setFailed(true);
      if (!focusTaken) {
        focusTaken = true;
        element.querySelector<HTMLElement>(trigger)?.focus();
        queueMicrotask(() => {
          focusTaken = false;
        });
      }
    };
    element.addEventListener("invalid", onInvalid, true);
    return () => element.removeEventListener("invalid", onInvalid, true);
  }, [root, trigger]);
  const reset = useCallback(() => setFailed(false), []);
  return [failed, reset] as const;
}

/** Only the first invalid control of one form check takes focus, as the browser does. */
let focusTaken = false;
