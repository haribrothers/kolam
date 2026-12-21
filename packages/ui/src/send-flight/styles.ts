import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ButtonProps } from "../button";

/** The six corners of the button's sheet: the rectangle, then the paper plane it folds into. */
export const sheetShapes = {
  flat: "polygon(0% 0%,100% 0%,100% 50%,100% 100%,0% 100%,0% 50%)",
  // Tail top, along the top fold to the nose, the nose, back along the bottom fold, tail bottom
  // and the notch between the tails.
  plane: "polygon(36% 10%,64% 46%,70% 50%,64% 54%,36% 90%,44% 50%)",
} as const;

export const sendFlightKeyframes =
  "@keyframes send-flight-in{from{opacity:0;transform:scale(.94)}}";

export const sendFlightStyles = tv({
  slots: {
    root: [
      "group/send isolate",
      // While the plane is out, the button's own fill steps aside for its sheet.
      "data-flight:bg-transparent data-flight:text-transparent data-flight:shadow-none data-flight:hover:bg-transparent",
    ],
    sheet:
      "pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-[linear-gradient(to_bottom,var(--primary)_50%,var(--primary-hover)_50%)] opacity-0 group-data-flight/send:opacity-100",
    label:
      "inline-flex items-center gap-2 motion-safe:animate-[send-flight-in_var(--duration-base)_var(--ease-enter)_both]",
    announced: "sr-only",
  },
});

export interface SendFlightProps extends Omit<ButtonProps, "children" | "onClick" | "loading"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "message"
   */
  preset?: "message" | "invite" | "share";
  /** Sends. While its promise is pending the button is busy; a rejection shows Retry. */
  onSend?: () => unknown;
  /**
   * The button's label before it sends.
   * @default "Send"
   */
  label?: string;
  /**
   * What the button says once it has sent.
   * @default "Sent"
   */
  doneLabel?: string;
  /**
   * What it says when sending failed; pressing it sends again.
   * @default "Retry"
   */
  retryLabel?: string;
  /**
   * Where the plane flies: up and away, or straight along the line.
   * @default "rise"
   */
  flight?: "rise" | "straight";
  /**
   * How long the done label stays, in ms, before the label comes back. 0 keeps it.
   * @default 2400
   */
  hold?: number;
  /** An icon before the label; a paper plane unless you give one. */
  icon?: ReactNode;
}
