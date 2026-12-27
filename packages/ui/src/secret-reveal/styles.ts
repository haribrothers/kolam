import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const secretRevealStyles = tv({
  slots: {
    root: "flex w-full max-w-md flex-col gap-1.5",
    label: "font-medium text-foreground text-sm",
    field: [
      "flex h-control items-center gap-1 rounded-control border border-input bg-background-sunken ps-3 pe-1",
    ],
    text: "flex min-w-0 flex-1 overflow-hidden whitespace-pre font-mono text-foreground text-sm",
    // Each character: its mask, and the real one rising into its place in turn.
    cell: "relative inline-grid [&>*]:[grid-area:1/1]",
    mask: [
      "select-none text-muted-foreground transition-[opacity,transform] duration-(--duration-fast) ease-standard [transition-delay:calc(var(--k-at)*var(--k-each))]",
      "group-data-shown/secret:-translate-y-[40%] group-data-shown/secret:opacity-0",
    ],
    char: [
      "translate-y-[45%] text-accent-text opacity-0 transition-[opacity,transform,color] duration-(--duration-base) ease-enter [transition-delay:calc(var(--k-at)*var(--k-each))]",
      "group-data-shown/secret:translate-y-0 group-data-shown/secret:text-foreground group-data-shown/secret:opacity-100",
      "group-data-still/secret:transition-none",
    ],
    toggle: [
      "inline-flex h-control-sm shrink-0 cursor-pointer items-center gap-1.5 rounded-badge px-2 font-medium text-muted-foreground text-xs",
      "transition-colors duration-(--duration-fast) hover:bg-muted hover:text-foreground focus-visible:shadow-focus-ring outline-none",
      "[&_svg]:size-icon-sm pointer-coarse:min-h-touch-min",
    ],
  },
});

export interface SecretRevealProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "api-key"
   */
  preset?: "api-key" | "quick" | "slow-reveal";
  /** The secret. It is in the page only while it shows. */
  value: string;
  /**
   * What it is, shown above it and heard by screen readers.
   * @default "API key"
   */
  label?: string;
  /**
   * The character each hidden one shows as.
   * @default "•"
   */
  mask?: string;
  /**
   * How long the whole key takes to reveal, in ms, one character after another.
   * @default 600
   */
  speed?: number;
  /**
   * Shows it at first, as when it has just been made.
   * @default false
   */
  defaultShown?: boolean;
}
