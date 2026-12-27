import type { ComponentProps, MouseEvent } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

export const marqueeMenuStyles = tv({
  slots: {
    root: "@container relative w-full text-foreground",
    list: "m-0 flex list-none flex-col p-0",
    link: [
      "relative flex min-h-[clamp(3.5rem,15cqi,7rem)] w-full items-center rounded-control px-[clamp(0.75rem,3cqi,2rem)] font-semibold text-[length:clamp(1.625rem,8cqi,4rem)] text-inherit leading-none tracking-tight no-underline pointer-coarse:min-h-touch-min",
      focusRing,
    ],
    here: "me-[0.4em] inline-block size-[0.22em] shrink-0 rounded-full bg-current",
    // Over the rows, cut to one window that goes from row to row.
    sheet:
      "pointer-events-none absolute inset-0 overflow-hidden bg-[var(--menu-strip)] text-[color:var(--menu-strip-ink)] [clip-path:inset(50%)] max-sm:hidden forced-colors:hidden",
    strip: "absolute inset-x-0 flex items-center [translate:var(--menu-slip,0px_0px)]",
    words:
      "whitespace-nowrap font-semibold text-[length:clamp(1.625rem,8cqi,4rem)] leading-none tracking-tight",
    picture:
      "h-[clamp(2.25rem,9.5cqi,4.5rem)] w-[clamp(4.5rem,20cqi,10rem)] shrink-0 rounded-full object-cover",
    mark: "size-[clamp(0.5rem,2cqi,0.875rem)] shrink-0 rounded-full bg-current",
  },
  variants: {
    align: { start: {}, centre: { link: "justify-center text-center" } },
    dividers: { true: { list: "divide-y divide-border border-border border-y" } },
  },
  defaultVariants: { align: "start", dividers: true },
});

export interface MarqueeMenuItem {
  label: string;
  href: string;
  /** The address of the picture that runs past between the words. */
  image?: string;
}

export interface MarqueeMenuProps extends Omit<ComponentProps<"nav">, "children" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "river-banner"
   */
  preset?: "river-banner" | "night-train" | "warm-honey" | "quiet-index";
  /** The rows, in order. */
  items: readonly MarqueeMenuItem[];
  /** The `href` of the page the visitor is on, such as the router's path. */
  current?: string;
  /** Called when a row is picked. Call `event.preventDefault()` to go there with a router. */
  onPick?: (item: MarqueeMenuItem, event: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * What the navigation is, for screen readers.
   * @default "Main"
   */
  label?: string;
  /**
   * How fast the strip runs.
   * @default "normal"
   */
  speed?: "normal" | "slow" | "fast";
  /**
   * How far the strip leans toward the pointer, 0 to 1.
   * @default 0.4
   */
  follow?: number;
  /**
   * How far the strip draws out, like liquid, as it goes from row to row, 0 to 1.
   * @default 0.6
   */
  stretch?: number;
  /**
   * The strip's ground. A theme colour or any CSS colour.
   * @default "foreground"
   */
  color?: ColorToken | CssColor;
  /**
   * Where the words of a row start.
   * @default "start"
   */
  align?: "start" | "centre";
  /**
   * Lines between the rows.
   * @default true
   */
  dividers?: boolean;
}
