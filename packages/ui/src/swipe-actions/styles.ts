import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

/** One action a row offers, both behind the swipe and in its "More actions" menu. */
export interface SwipeAction {
  /** Its label, such as "Archive". */
  label: string;
  /** Runs when it is chosen. */
  onSelect: () => void;
  /** Shown in `danger`, and last; only for an action that destroys something. */
  destructive?: boolean;
  /** An icon beside the label in the tray. */
  icon?: ReactNode;
}

export const swipeActionsStyles = tv({
  slots: {
    root: "relative isolate flex overflow-hidden",
    // The tray sits under the row at its end edge, the actions side by side.
    tray: "absolute inset-y-0 end-0 -z-10 flex items-stretch gap-px",
    action: "h-full! min-w-20 rounded-none!",
    row: "flex min-w-0 flex-1 touch-pan-y items-center gap-2 bg-surface will-change-transform",
    content: "min-w-0 flex-1",
    more: "shrink-0",
  },
});

export interface SwipeActionsProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "inbox"
   */
  preset?: "inbox" | "light-touch" | "deliberate";
  /** The row's actions, in order; a destructive one goes last. */
  actions: readonly SwipeAction[];
  /** How far a touch swipe toward the start edge must go to show the actions, in px: 40 to 160. */
  threshold?: number;
  /** What can swipe the row: a touch only, or a mouse and pen too. */
  pointers?: "touch" | "any";
  /** The spring the row settles on when it is let go. */
  spring?: "snappy" | "gentle" | "bouncy";
  /** What the row's "More actions" button is called for screen readers; name the row in it. */
  moreLabel?: string;
  /** The row's content. */
  children?: ReactNode;
}
