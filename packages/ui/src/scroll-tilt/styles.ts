import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const scrollTiltStyles = tv({
  slots: {
    root: "w-full",
    // The perspective is in the transform itself, so the panel's shadow leans with it.
    panel:
      "overflow-clip border border-border bg-surface shadow-overlay [--tilt-far:var(--perspective-near,600px)] [--tilt-side:1] rtl:[--tilt-side:-1]",
  },
});

export interface ScrollTiltProps extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "drafting-table"
   */
  preset?: "drafting-table" | "roof-tilt" | "book-stand" | "steep-hill";
  /** The panel: a screenshot, a video or anything else. */
  children: ReactNode;
  /**
   * How far the panel leans back as it comes into view, 5 to 40 degrees.
   * @default 20
   */
  angle?: number;
  /**
   * How far one side of it turns away too, in degrees. It turns the other way in right-to-left
   * text.
   * @default 0
   */
  turn?: number;
  /**
   * Leans forward again as it leaves at the top.
   * @default false
   */
  leave?: boolean;
  /**
   * How large the panel is as it comes into view, 0.6 to 1.
   * @default 1
   */
  scale?: number;
  /**
   * How far the panel fades in on its way, 0 to 1.
   * @default 0
   */
  fade?: number;
  /**
   * The panel's corners, in px.
   * @default 16
   */
  radius?: number;
}
