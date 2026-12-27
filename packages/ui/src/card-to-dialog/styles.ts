import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { CardProps } from "../card";

export const cardToDialogStyles = tv({
  slots: {
    // The card wears the focus ring of the button that covers it.
    root: "overflow-clip has-[[aria-haspopup=dialog]:focus-visible]:shadow-focus-ring",
    // Covers the card, so a click anywhere on it opens the dialog and it is one Tab stop.
    trigger:
      "absolute inset-0 z-1 !size-full rounded-[inherit] bg-transparent p-0 hover:bg-transparent active:bg-transparent focus-visible:!shadow-none",
    hint: "grid size-8 shrink-0 place-items-center rounded-pill border border-border text-muted-foreground",
    // The card's shape grows into it, so it has no entrance of its own.
    content: "overflow-clip [--dialog-enter-scale:1]",
    media:
      "-mx-5 -mt-5 max-h-[45%] min-h-0 shrink overflow-hidden [&>img]:block [&>img]:h-full [&>img]:w-full [&>img]:object-cover",
    // Reads on a picture as well as on the dialog's own ground.
    close:
      "[&>[data-slot=button]]:rounded-pill [&>[data-slot=button]]:bg-surface [&>[data-slot=button]]:text-foreground",
  },
});

export interface CardToDialogProps
  extends Omit<CardProps, "title" | "href" | "render" | "asChild"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "reading-table"
   */
  preset?: "reading-table" | "map-table" | "whole-wall" | "plain-print";
  /** The title of the card and of its dialog. */
  title: string;
  /** A line under the title, in both. */
  description?: ReactNode;
  /** A picture at the top of both, edge to edge. */
  media?: ReactNode;
  /** What only the dialog shows. */
  children?: ReactNode;
  /** The dialog's buttons, at its end. */
  actions?: ReactNode;
  /**
   * How wide the dialog is: 520 px, 720 px, or the whole window.
   * @default "md"
   */
  size?: "md" | "lg" | "full";
  /**
   * Shows a small plus sign on the card, so people see that it opens.
   * @default true
   */
  hint?: boolean;
  open?: boolean;
  /** Opens the dialog at first, when it is not controlled. */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
}
