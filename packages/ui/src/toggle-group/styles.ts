import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const toggleGroupStyles = tv({
  base: "inline-flex w-fit items-center data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-stretch [&>*:focus-visible]:z-10 [&>[data-state-focus]]:z-10",
  variants: {
    variant: {
      // Items sit 2 px inside the border, so their corners are one step smaller than the group's.
      default:
        "gap-0.5 rounded-control border-[length:var(--toggle-group-border-width,var(--border-width-control,1px))] border-[color:var(--toggle-group-border-color,var(--border-color-surface,var(--border)))] bg-surface p-0.5 [&>*]:rounded-badge",
      outline: "",
    },
    orientation: {
      horizontal: "",
      vertical: "",
    },
  },
  compoundVariants: [
    {
      variant: "outline",
      orientation: "horizontal",
      class:
        "[&>*]:rounded-none [&>*:first-child]:rounded-s-control [&>*:last-child]:rounded-e-control [&>*:not(:first-child)]:-ms-px",
    },
    {
      variant: "outline",
      orientation: "vertical",
      class:
        "[&>*]:rounded-none [&>*:first-child]:rounded-t-control [&>*:last-child]:rounded-b-control [&>*:not(:first-child)]:-mt-px",
    },
  ],
  defaultVariants: { variant: "default", orientation: "horizontal" },
});

export interface ToggleGroupProps
  extends Omit<ComponentProps<"div">, "defaultValue" | "onChange" | "dir"> {
  /** "single" keeps at most one item on; "multiple" lets any number be on. */
  type: "single" | "multiple";
  /** The pressed item (single) or items (multiple), when you control it. */
  value?: string | string[];
  /** The pressed item or items at first, when the group keeps its own state. */
  defaultValue?: string | string[];
  /** Called with the new value: a string in single mode ("" when none), an array in multiple. */
  onValueChange?: (value: string | string[]) => void;
  /** Single mode: the only pressed item can't be turned off. */
  required?: boolean;
  disabled?: boolean;
  variant?: "default" | "outline";
  size?: "sm" | "md" | "lg";
  orientation?: "horizontal" | "vertical";
}

export interface ToggleGroupItemProps extends Omit<ComponentProps<"button">, "value"> {
  /** Identifies the item in the group's value. */
  value: string;
}

/** A value as the array both primitives work with. */
export function toValueArray(value: string | string[] | undefined): string[] | undefined {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) return value;
  return value === "" ? [] : [value];
}
