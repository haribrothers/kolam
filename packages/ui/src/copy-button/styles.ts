import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { disabledControl, focusRing, touchHitArea } from "../../system/control";

export const copyButtonStyles = tv({
  slots: {
    root: "relative inline-flex shrink-0 align-middle",
    button: [
      "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-badge font-medium text-muted-foreground text-xs",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-muted hover:text-foreground active:bg-muted-hover",
      "data-copied:bg-success-subtle data-copied:text-success-text",
      "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
      focusRing,
      disabledControl,
      touchHitArea,
    ],
    check: "text-success",
    // Over the button and the text before it, so the confirmation never moves the text.
    pill: "pointer-events-none absolute inset-y-0 end-0 flex items-center gap-1 rounded-badge bg-success-subtle px-2 text-success-text",
    message:
      "absolute end-0 top-full z-(--z-tooltip) mt-1 w-max max-w-64 rounded-badge border border-border bg-popover px-2 py-1.5 text-foreground text-xs shadow-overlay",
    fallback:
      "mt-1.5 block w-full rounded-badge border border-input bg-surface px-1.5 py-0.5 font-mono text-xs",
  },
  variants: {
    variant: {
      default: { button: "border border-border bg-surface" },
      inline: { button: "bg-transparent" },
    },
    size: {
      sm: { button: "h-chip min-w-chip" },
      md: { button: "h-control-sm min-w-control-sm" },
    },
    withLabel: {
      true: { button: "px-2.5" },
      false: { button: "px-0" },
    },
  },
  defaultVariants: { variant: "default", size: "md", withLabel: false },
});

export interface CopyButtonProps
  extends Omit<ComponentProps<"button">, "value" | "onCopy" | "children"> {
  /** The exact text to put on the clipboard. */
  value: string;
  /** A visible label beside the icon, such as "Copy". Without it the button shows only the icon. */
  label?: string;
  /** Called with the value after it reaches the clipboard. */
  onCopy?: (value: string) => void;
  /** sm 28 px, md 32 px. */
  size?: "sm" | "md";
  /** inline: borderless, for use inside an input or a code block. */
  variant?: "default" | "inline";
}
