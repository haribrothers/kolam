import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";
import { focusRing } from "../../system/control";

/** How the parts come and go. Leaving has names of its own, so it starts over when it closes. */
export const menuOverlayCss = [
  "@keyframes kolam-menu-sweep{from{transform:translateX(calc(var(--menu-from)*101%))}}",
  "@keyframes kolam-menu-sweep-out{to{transform:translateX(calc(var(--menu-from)*101%))}}",
  "@keyframes kolam-menu-rise{from{transform:translateY(112%) rotate(4deg)}}",
  "@keyframes kolam-menu-count{from{opacity:0;transform:translateY(0.6em)}}",
  "@keyframes kolam-menu-pop{from{transform:scale(0)}}",
  "@keyframes kolam-menu-pop-out{to{transform:scale(0)}}",
  "@keyframes kolam-menu-fade{from{opacity:0}}",
  "@keyframes kolam-menu-fade-out{to{opacity:0}}",
  "@keyframes kolam-menu-open{from{clip-path:var(--menu-shut)}}",
  "@keyframes kolam-menu-shut{to{clip-path:var(--menu-shut)}}",
  "@keyframes kolam-menu-card{from{opacity:0;transform:translateY(28px) scale(0.96)}}",
  // The button's words roll and its two strokes cross; closing, both go back.
  "@keyframes kolam-menu-turn{from{transform:var(--menu-was)}to{transform:var(--menu-is)}}",
  "@keyframes kolam-menu-turn-back{from{transform:var(--menu-is)}to{transform:var(--menu-was)}}",
].join("");

/** One of a row's own times: the stagger token for each item before it, after the way in. */
const nth = "calc(var(--menu-wait) + var(--menu-nth, 0) * var(--stagger))";

export const menuOverlayStyles = tv({
  slots: {
    root: "relative flex w-full text-foreground",
    // The page's bar and the open menu's: the same box, so one takes the other's place unseen.
    bar: "flex min-h-14 w-full items-center gap-3 rounded-full border border-transparent ps-4 pe-1.5",
    logo: "flex shrink-0 items-center whitespace-nowrap",
    space: "flex-1",
    toggle: [
      "relative inline-flex h-11 min-w-0 cursor-pointer select-none items-center justify-end gap-3 rounded-full bg-transparent px-4 font-[number:var(--weight-control,500)] text-inherit text-sm shadow-none hover:bg-hover",
      focusRing,
    ],
    turn: "[transform:var(--menu-is)] [animation:kolam-menu-turn_var(--duration-slow)_var(--ease-standard)_both] group-data-[closing]/menu:[animation:kolam-menu-turn-back_var(--duration-slow)_var(--ease-standard)_both] group-data-[still]/menu:[animation:none]",
    words: "grid overflow-hidden text-end leading-[1.4] [&>*]:[grid-area:1/1]",
    mark: "relative block size-4 [&>*]:absolute [&>*]:inset-x-0 [&>*]:top-1/2 [&>*]:-mt-px [&>*]:h-0.5 [&>*]:rounded-full [&>*]:bg-current",
    // The dialog itself is only the room the menu is in: each style brings its own ground.
    dialog:
      // It clips and never scrolls, so taking focus can't push what is still sweeping in.
      "block overflow-clip border-0 bg-transparent p-0 shadow-none backdrop-filter-none transition-none [--dialog-enter-scale:1] starting:opacity-100",
    screen: [
      "group/menu absolute inset-0 overflow-clip text-foreground data-[closing]:pointer-events-none",
      // The side it sweeps in from: 1 is the right, -1 the left.
      "[--menu-from:1] rtl:[--menu-from:-1] data-[side=start]:[--menu-from:-1] rtl:data-[side=start]:[--menu-from:1]",
    ],
    place: "absolute z-10 flex",
    panel: [
      "absolute inset-0 [animation:kolam-menu-sweep_var(--duration-page)_var(--ease-in-out)_both] [animation-delay:calc(var(--menu-nth)*var(--stagger)*1.75)]",
      "group-data-[closing]/menu:[animation:kolam-menu-sweep-out_var(--duration-slower)_var(--ease-in-out)_both] group-data-[closing]/menu:[animation-delay:calc((2-var(--menu-nth))*var(--stagger)*1.25)]",
      "group-data-[still]/menu:hidden",
    ],
    ground: [
      "absolute inset-0 bg-background",
      "group-data-[still]/menu:[animation:kolam-menu-fade_var(--duration-fast)_both]",
      "group-data-[still]/menu:group-data-[closing]/menu:[animation:kolam-menu-fade-out_var(--duration-fast)_both]",
    ],
    body: "@container absolute inset-0 flex flex-col overflow-y-auto overscroll-contain",
    list: "m-0 flex list-none p-0",
    row: "",
    link: ["relative no-underline text-foreground", focusRing],
    number:
      "text-muted-foreground tabular-nums [animation:kolam-menu-count_var(--duration-slow)_var(--ease-enter)_both] group-data-[still]/menu:[animation:none]",
    words2: "",
    // On a phone a card's own links share lines, so all three cards are in sight.
    inner: "m-0 mt-auto flex list-none flex-wrap gap-x-4 p-0 pt-1 @sm:flex-col @sm:pt-4",
    innerLink: [
      "flex min-h-7 items-center rounded-control text-foreground text-xs leading-tight no-underline underline-offset-4 hover:underline aria-[current=page]:font-semibold @2xl:min-h-8 @2xl:text-sm pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min",
      focusRing,
    ],
    footer: [
      "relative z-10 text-muted-foreground text-sm [animation:kolam-menu-fade_var(--duration-slower)_var(--ease-enter)_both] [animation-delay:calc(var(--menu-wait)+var(--duration-fast)*2)]",
      "group-data-[still]/menu:[animation:none]",
    ],
  },
  variants: {
    style: {
      list: {
        ground: [
          "[animation:kolam-menu-sweep_var(--duration-page)_var(--ease-in-out)_both] [animation-delay:calc(var(--menu-panels)*var(--stagger)*1.75)]",
          "group-data-[closing]/menu:[animation:kolam-menu-sweep-out_var(--duration-slower)_var(--ease-in-out)_both]",
        ],
        body: "px-6 pt-24 pb-6",
        list: "my-auto w-full flex-col gap-1",
        link: "group/link flex w-fit max-w-full items-start gap-3 rounded-control pe-4",
        number: "mt-[0.9em] w-6 shrink-0 text-xs",
        words2: [
          "block overflow-hidden pb-[0.12em] font-semibold text-[length:clamp(2rem,11cqi,5.5rem)] leading-[1.05] tracking-tight",
          "transition-[translate,color] duration-(--duration-slow) ease-standard",
          "group-hover/link:text-[color:var(--menu-ink)] group-focus-visible/link:text-[color:var(--menu-ink)]",
          "motion-safe:group-hover/link:translate-x-3 motion-safe:rtl:group-hover/link:-translate-x-3 group-data-[still]/menu:!translate-x-0",
          "[&>span]:block [&>span]:origin-bottom-left [&>span]:[animation:kolam-menu-rise_var(--duration-page)_var(--ease-enter)_both] rtl:[&>span]:origin-bottom-right",
          "group-data-[still]/menu:[&>span]:[animation:none]",
        ],
      },
      bubbles: {
        ground: [
          "bg-[color-mix(in_oklab,var(--background)_78%,transparent)] [-webkit-backdrop-filter:var(--float-filter,blur(var(--space-5)))] [backdrop-filter:var(--float-filter,blur(var(--space-5)))] contrast-more:bg-background [[data-transparency=reduce]_&]:bg-background",
          "[animation:kolam-menu-fade_var(--duration-slow)_var(--ease-enter)_both]",
          "group-data-[closing]/menu:[animation:kolam-menu-fade-out_var(--duration-base)_var(--ease-exit)_both] group-data-[closing]/menu:[animation-delay:var(--duration-fast)]",
        ],
        body: "px-4 pt-20 pb-6",
        list: "m-auto max-w-4xl flex-wrap justify-center gap-3",
        row: [
          "[animation:kolam-menu-pop_var(--menu-spring-time,var(--duration-slow))_var(--menu-spring,var(--ease-enter))_both]",
          "group-data-[closing]/menu:[animation:kolam-menu-pop-out_var(--duration-base)_var(--ease-exit)_both] group-data-[closing]/menu:[animation-delay:calc(var(--menu-back)*var(--stagger)*0.6)]",
          "group-data-[still]/menu:![animation:none]",
        ],
        link: [
          "flex min-h-[clamp(4.5rem,18cqi,8rem)] items-center justify-center rounded-full border border-border bg-surface px-[clamp(1.75rem,7cqi,3.5rem)] font-semibold text-[length:clamp(1.375rem,6cqi,2.75rem)] tracking-tight",
          "transition-[rotate,scale,background-color,color,border-color] duration-(--duration-slow) ease-[var(--menu-spring,var(--ease-standard))]",
          "hover:border-transparent hover:bg-[var(--menu-tile)] hover:text-[color:var(--menu-tile-ink)] focus-visible:border-transparent focus-visible:bg-[var(--menu-tile)] focus-visible:text-[color:var(--menu-tile-ink)] aria-[current=page]:border-foreground",
          "motion-safe:hover:[rotate:var(--menu-lean)] motion-safe:hover:[scale:1.06] motion-safe:focus-visible:[rotate:var(--menu-lean)]",
          "group-data-[still]/menu:![rotate:none] group-data-[still]/menu:![scale:none] group-data-[still]/menu:transition-none",
        ],
      },
      cards: {
        bar: "border-border bg-surface",
        // Over its closed height it springs down past its end, so it has some of its ground to spare.
        place:
          "[filter:drop-shadow(0_12px_28px_rgb(0_0_0/0.18))] group-data-[still]/menu:[animation:kolam-menu-fade_var(--duration-fast)_both] group-data-[still]/menu:group-data-[closing]/menu:[animation:kolam-menu-fade-out_var(--duration-fast)_both]",
        ground: "hidden",
        body: [
          "static max-h-(--menu-high) w-full bg-surface pb-9 [clip-path:inset(0_0_28px_0_round_28px)]",
          "[animation:kolam-menu-open_var(--menu-spring-time,var(--duration-slow))_var(--menu-spring,var(--ease-enter))_both]",
          "group-data-[closing]/menu:[animation:kolam-menu-shut_var(--duration-slow)_var(--ease-in-out)_both]",
          "group-data-[still]/menu:![animation:none]",
        ],
        list: "grid grid-cols-1 gap-2 px-2 pt-1 pb-0.5 @sm:grid-cols-[repeat(var(--menu-cards),minmax(0,1fr))]",
        row: [
          "flex flex-col rounded-[1.25rem] bg-[color-mix(in_oklab,var(--menu-tile)_16%,var(--surface))] p-3 @sm:min-h-44 @2xl:min-h-52 @2xl:p-4",
          "[animation:kolam-menu-card_var(--duration-slower)_var(--ease-enter)_both]",
          "group-data-[closing]/menu:[animation:kolam-menu-fade-out_var(--duration-fast)_both]",
          "group-data-[still]/menu:![animation:none]",
        ],
        link: "group/link flex items-center justify-between gap-2 rounded-control font-semibold text-base @2xl:text-lg [&_svg]:hidden @2xl:[&_svg]:block",
        footer: "px-6 pt-2",
      },
    },
    /** The open menu's bar: its button says Close, and its mark is a cross. */
    open: { true: { bar: "" } },
  },
  compoundVariants: [
    { style: ["list", "bubbles"], open: false, class: { bar: "border-border bg-surface" } },
    { style: "cards", open: true, class: { bar: "rounded-none border-transparent" } },
  ],
  defaultVariants: { open: false },
});

/** An item's place in the row, as the time it waits before it comes in. */
export const waits = { animationDelay: nth } as const;

export interface MenuOverlayLink {
  label: string;
  href: string;
  /** With `cards`, the links inside this one's card. */
  links?: readonly { label: string; href: string }[];
}

export interface MenuOverlayProps extends Omit<ComponentProps<"nav">, "style" | "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "silk-screens"
   */
  preset?: "silk-screens" | "river-pebbles" | "spice-box" | "side-door" | "open-hand";
  /** The links, in order. `cards` shows the first three, each with its own links. */
  links: readonly MenuOverlayLink[];
  /** The `href` of the page the visitor is on, such as the router's path. */
  current?: string;
  /** Called when a link is picked. Call `event.preventDefault()` to go there with a router. */
  onPick?: (link: { label: string; href: string }, event: MouseEvent<HTMLAnchorElement>) => void;
  /** Called when the menu opens and when it has closed. */
  onOpenChange?: (open: boolean) => void;
  /**
   * What the navigation is, for screen readers.
   * @default "Main"
   */
  label?: string;
  /**
   * Big links that rise out of their own line, round tiles that pop in, or the bar itself opening
   * downward into a row of cards.
   * @default "list"
   */
  style?: "list" | "bubbles" | "cards";
  /**
   * The colour of the first panel, of every other tile and card, and of a link you point at. A
   * theme colour or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * The colour of the second panel and of the tiles and cards between.
   * @default "chart-2"
   */
  color2?: ColorToken | CssColor;
  /**
   * Small numbers beside the links of the list.
   * @default true
   */
  numbers?: boolean;
  /**
   * The side the list's panels sweep in from.
   * @default "end"
   */
  side?: "end" | "start";
  /**
   * How many coloured panels sweep in before the list, 0 to 2.
   * @default 2
   */
  panels?: number;
  /**
   * How far tiles and cards swing past their size as they open, 0 to 1.
   * @default 0.3
   */
  bounce?: number;
  /**
   * With `cards`, whether pointing at the bar opens it too.
   * @default "click"
   */
  openOn?: "click" | "hover";
  /**
   * The words on the button that opens it.
   * @default "Menu"
   */
  menuLabel?: string;
  /**
   * The words on the button that closes it.
   * @default "Close menu"
   */
  closeLabel?: string;
  /** Something at the start of the bar, such as a logo. */
  logo?: ReactNode;
  /** Something below the links, such as an address or a phone number. */
  footer?: ReactNode;
  /** Where the menu opens: the whole page, or inside this element. */
  container?: HTMLElement | null;
}
