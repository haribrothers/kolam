import { type HTMLAttributes, type ReactNode, useEffect, useRef } from "react";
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

/** Whether motion is reduced for an element: `data-reduced-motion` on it or an ancestor, else the system. */
function reducedMotion(element: Element): boolean {
  if (element.closest('[data-reduced-motion="always"]')) return true;
  if (element.closest('[data-reduced-motion="never"]')) return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

/** A duration token (`120ms`, `0.12s`) in milliseconds. */
function milliseconds(value: string): number {
  const number = Number.parseFloat(value);
  if (!Number.isFinite(number)) return 0;
  return value.trim().endsWith("ms") ? number : number * 1000;
}

/**
 * A typed character grows in from --otp-enter-scale over --duration-fast with --ease-enter; with
 * reduced motion it fades in instead. At the default scale of 1 it just appears. Put the returned
 * ref on an element round the boxes.
 */
export function useCharacterEnter(value: string) {
  const ref = useRef<HTMLDivElement>(null);
  const previous = useRef(value);
  useEffect(() => {
    const before = previous.current;
    previous.current = value;
    const root = ref.current;
    if (!root || value === before) return;
    const slots = root.querySelectorAll<HTMLElement>('[data-slot="input-otp-slot"]');
    for (let index = 0; index < value.length; index++) {
      const slot = slots[index];
      if (value[index] === before[index] || !slot || typeof slot.animate !== "function") continue;
      const style = getComputedStyle(slot);
      const scale = Number.parseFloat(style.getPropertyValue("--otp-enter-scale"));
      if (!Number.isFinite(scale) || scale === 1) continue;
      const duration = milliseconds(style.getPropertyValue("--duration-fast"));
      if (reducedMotion(slot)) {
        slot.animate([{ color: "transparent" }, { color: style.color }], { duration });
      } else {
        const size = style.fontSize;
        slot.animate([{ fontSize: `calc(${size} * ${scale})` }, { fontSize: size }], {
          duration,
          easing: style.getPropertyValue("--ease-enter").trim() || "ease-out",
        });
      }
    }
  }, [value]);
  return ref;
}
