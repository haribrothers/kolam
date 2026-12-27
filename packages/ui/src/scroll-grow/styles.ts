import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const scrollGrowStyles = tv({
  slots: {
    root: "w-full [container-type:inline-size]",
    // --scroll-view is the height of what scrolls it, once the page is live.
    track: "[--grow-view:var(--scroll-view,100svh)]",
    stage: "relative h-(--grow-view) overflow-clip",
    // The frame is laid out at its full size and only scaled, so nothing is laid out as it grows.
    frame: "absolute inset-0",
    clip: "absolute inset-0 overflow-clip bg-muted",
    // The page's colour outside a rounded corner.
    corner: "pointer-events-none absolute aspect-square",
    media: "size-full [&>*]:block [&>*]:size-full [&>*]:object-cover",
    scrim: "pointer-events-none absolute inset-0 bg-media-ground",
    words: "pointer-events-none absolute inset-0 grid place-items-center",
    title: [
      "m-0 flex flex-col items-center text-balance text-center font-semibold text-(--media-foreground) leading-[1.05] tracking-tight",
      "text-[clamp(1.125rem,calc(var(--grow-start)*0.13*1cqw),4.5rem)] w-[min(calc(var(--grow-start)*0.86*1cqw),20ch)]",
    ],
    half: "relative block max-w-full",
    // A soft patch of dark behind the words alone, for pictures the scrim is too light for.
    patch: "-inset-x-[0.4em] -inset-y-[0.15em] -z-1 absolute rounded-lg bg-media-ground blur-md",
  },
  variants: {
    still: {
      true: {
        title: "text-[clamp(1.5rem,6cqw,4.5rem)] w-auto max-w-[20ch]",
      },
      false: {
        track: "h-[calc(var(--grow-view)*var(--grow-length))]",
        stage: "sticky top-0",
        frame: "[transform:scale(calc(var(--grow-start)/100))]",
      },
    },
  },
});

export interface ScrollGrowProps extends Omit<ComponentProps<"div">, "children" | "title"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "curtain-up"
   */
  preset?: "curtain-up" | "village-gate" | "market-poster" | "lamp-glow";
  /** The picture or video. It fills the frame and is cropped to it. */
  children: ReactNode;
  /**
   * How wide the frame is at first, in percent of its full width.
   * @default 42
   */
  startWidth?: number;
  /**
   * The frame's corners at first, in px.
   * @default 24
   */
  startRadius?: number;
  /**
   * The frame's corners at its full width, in px.
   * @default 0
   */
  endRadius?: number;
  /**
   * How far in the picture starts, 1 to 2. It eases back to 1 as the frame grows.
   * @default 1.35
   */
  zoom?: number;
  /**
   * How far the page scrolls while the frame grows, in heights of the view.
   * @default 1.2
   */
  distance?: number;
  /**
   * How long the full frame stays before it moves on, in heights of the view.
   * @default 0.35
   */
  hold?: number;
  /**
   * Words over the picture, which go as it grows.
   * @default ""
   */
  title?: string;
  /**
   * How the title goes: its two halves part to the sides, or it fades where it is.
   * @default "part"
   */
  titleMotion?: "part" | "fade";
  /**
   * How dark the picture is under the title, 0 to 0.9. It clears as the title goes.
   * @default 0.45
   */
  scrim?: number;
  /**
   * The colour of the page behind the frame, which its round corners are cut out with.
   * @default "background"
   */
  ground?: "background" | ColorToken | CssColor;
}
