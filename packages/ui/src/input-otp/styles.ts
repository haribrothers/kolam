import type { HTMLAttributes, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, fieldFocus, invalidField } from "../../system/control";

export const inputOtpStyles = tv({
  slots: {
    wrapper: "flex flex-col gap-1.5",
    root: "flex items-center gap-2 pointer-coarse:flex-wrap pointer-coarse:gap-1",
    slot: [
      "rounded-control border border-input bg-surface p-0 text-center font-medium text-foreground tabular-nums",
      "caret-ring hover:border-input-hover",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      fieldFocus,
      invalidField,
      disabledControl,
      "pointer-coarse:h-touch-min pointer-coarse:w-touch-min",
    ],
    separator: "h-px w-2 shrink-0 bg-input",
    error: "flex items-center gap-1.5 text-danger-text text-xs [&_svg]:size-3.5 [&_svg]:shrink-0",
  },
  variants: {
    size: {
      md: { slot: "h-10 w-9 text-base" },
      lg: { slot: "h-12 w-11 text-lg" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface InputOtpProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue" | "color" | "dir"> {
  /** How many characters the code has. */
  length?: 4 | 6 | 8;
  /** The code typed so far. Leave it out (or use `defaultValue`) for an uncontrolled field. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Runs once each time the last box fills, by typing or by pasting the whole code. */
  onComplete?: (value: string) => void;
  /** Which characters the boxes accept. */
  pattern?: "digits" | "alphanumeric";
  /** Box height: md 40 px, lg 48 px. */
  size?: "md" | "lg";
  /** Marks every box invalid (aria-invalid and the danger border). */
  invalid?: boolean;
  /** An error under the boxes, such as "That code has expired. Send a new one." It also marks them invalid. */
  error?: ReactNode;
  disabled?: boolean;
  /** Submits the code with its form under this name. */
  name?: string;
  /** Focuses the first box on mount. */
  autoFocus?: boolean;
}

/** Where the separator goes: in the middle of a 6- or 8-character code. */
export function separatorAfter(length: number): number | undefined {
  return length >= 6 ? length / 2 - 1 : undefined;
}

export const patternTypes = { digits: "numeric", alphanumeric: "alphanumeric" } as const;
