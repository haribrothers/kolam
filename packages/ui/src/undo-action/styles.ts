import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

/** Coming in it rises and fades; going it sinks and fades, both on the motion tokens. */
export const undoActionKeyframes =
  "@keyframes undo-action-in{from{opacity:0;transform:translateY(6px) scale(.98)}}@keyframes undo-action-out{to{opacity:0;transform:translateY(6px) scale(.98)}}";

export const undoActionStyles = tv({
  slots: {
    root: [
      "group/undo inline-flex items-center gap-3 rounded-card border border-border bg-surface py-1.5 ps-4 pe-1.5 text-foreground text-sm",
      "motion-safe:animate-[undo-action-in_var(--duration-base)_var(--ease-enter)_both]",
      "data-leaving:motion-safe:animate-[undo-action-out_var(--duration-fast)_var(--ease-exit)_both] data-leaving:pointer-events-none",
      "motion-reduce:data-leaving:opacity-0 motion-reduce:transition-opacity motion-reduce:duration-(--duration-fast)",
    ],
    message: "min-w-0 truncate",
    button: "gap-2 ps-2",
    ring: "relative size-6 shrink-0",
    track: "fill-none stroke-border [stroke-width:2.5]",
    left: "fill-none stroke-(--k-ring) [stroke-linecap:round] [stroke-width:2.5]",
    seconds:
      "absolute inset-0 grid place-items-center font-medium text-[0.625rem] text-muted-foreground tabular-nums",
  },
});

export interface UndoActionProps
  extends Omit<ComponentProps<"div">, "children" | "color" | "onPointerEnter" | "onPointerLeave"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "theme-deleted"
   */
  preset?: "theme-deleted" | "quick-archive" | "long-wait";
  /**
   * What just happened, announced as it appears.
   * @default "Theme deleted"
   */
  message?: string;
  /**
   * How long Undo is offered, in ms: 3,000 to 15,000.
   * @default 5000
   */
  duration?: number;
  /**
   * The colour of the ring that empties: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * Shows the seconds left inside the ring. They always show with reduced motion.
   * @default false
   */
  showSeconds?: boolean;
  /** Called once when Undo is activated, before it leaves. */
  onUndo?: () => void;
  /** Called once when the ring has emptied, before it leaves. */
  onExpire?: () => void;
}
