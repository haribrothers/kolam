import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, fieldFocus, invalidField } from "../../system/control";

export const textareaStyles = tv({
  slots: {
    root: "flex w-full flex-col gap-1.5",
    field: [
      "block w-full min-w-0 rounded-control border border-input bg-surface px-3 py-2 text-foreground text-sm leading-5",
      "placeholder:text-placeholder hover:border-input-hover",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      fieldFocus,
      invalidField,
      disabledControl,
    ],
    counter: "self-end text-muted-foreground text-xs tabular-nums",
  },
  variants: {
    autoGrow: {
      true: { field: "resize-none" },
      false: { field: "resize-y" },
    },
    over: {
      true: { counter: "text-danger-text" },
      false: {},
    },
  },
  defaultVariants: { autoGrow: false, over: false },
});

export interface TextareaProps extends Omit<ComponentProps<"textarea">, "rows"> {
  /** Grows with the content from `minRows` to `maxRows`, then scrolls. */
  autoGrow?: boolean;
  /** The starting height in rows. Defaults to 3. */
  minRows?: number;
  /** With `autoGrow`, the tallest the field gets before it scrolls. Defaults to 12. */
  maxRows?: number;
  /** Shows "58 / 280" under the field. On by default when `maxLength` is set. */
  showCount?: boolean;
  /** Marks the field invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  /** Cmd/Ctrl + Enter submits the surrounding form. On by default; Enter alone adds a line. */
  submitOnModEnter?: boolean;
}
