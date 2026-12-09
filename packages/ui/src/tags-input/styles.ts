import { tv } from "tailwind-variants";
import {
  fieldFocusWithin,
  fieldSurface,
  invalidFieldWithin,
  touchHitArea,
  touchTarget,
} from "../../system/control";

export const tagsInputStyles = tv({
  slots: {
    root: "flex min-w-0 flex-col gap-1.5",
    // The group draws the field, so the focus halo follows focus anywhere inside it.
    group: [
      "flex w-full min-w-0 cursor-text flex-wrap items-center gap-1 text-foreground",
      fieldSurface,
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard hover:border-input-hover",
      fieldFocusWithin,
      "has-[[data-state-focus]]:border-ring has-[[data-state-focus]]:[--tw-ring-shadow:var(--field-focus-halo,var(--focus-halo))]",
      invalidFieldWithin,
      "has-disabled:pointer-events-none has-disabled:opacity-(--opacity-disabled)",
      touchTarget,
    ],
    tag: [
      "group/tag flex h-6 max-w-full items-center gap-1 rounded-chip bg-muted ps-2 pe-1 text-foreground text-xs",
      "has-[:focus-visible]:shadow-focus-ring data-duplicate:bg-danger-subtle data-duplicate:text-danger-text",
    ],
    tagLabel: "truncate",
    remove: [
      "relative flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground outline-none",
      touchHitArea,
      "hover:bg-muted-hover hover:text-foreground group-data-duplicate/tag:text-danger-text [&_svg]:size-3",
    ],
    input:
      "h-6 flex-1 bg-transparent px-1 text-foreground outline-none placeholder:text-placeholder disabled:cursor-not-allowed",
    error: "caption flex items-center gap-1 text-danger-text [&_svg]:size-3.5 [&_svg]:shrink-0",
    counter: "caption text-muted-foreground",
  },
  variants: {
    size: {
      sm: { group: "min-h-control-sm px-1 py-0.5 text-sm" },
      md: { group: "min-h-control px-1.5 py-1 text-sm" },
    },
    // At the limit the input only needs room for the caret.
    full: {
      true: { input: "min-w-4" },
      false: { input: "min-w-16" },
    },
  },
  defaultVariants: { size: "md", full: false },
});

export interface TagsInputProps {
  /** The tags. Use with `onValueChange` to control them. */
  value?: string[];
  /** The tags at first, when the input is not controlled. */
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** The most tags allowed. Shows a counter, such as "3 of 3 tags". */
  max?: number;
  /** Returns a message when a tag can't be added, or null when it can. */
  validate?: (tag: string) => string | null;
  /** Offered as the person types. */
  suggestions?: string[];
  /** Text in the input at first, not yet added as a tag. */
  defaultInputValue?: string;
  placeholder?: string;
  size?: "sm" | "md";
  invalid?: boolean;
  disabled?: boolean;
  /** Submits each tag with a form under this name. */
  name?: string;
  /** The input's id, for a `<label htmlFor>`. */
  id?: string;
  /** Classes for the root. */
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  /** Data attributes go to the input. */
  [dataAttribute: `data-${string}`]: string | undefined;
}
