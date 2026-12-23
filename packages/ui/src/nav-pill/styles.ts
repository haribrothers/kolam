import type { ComponentProps, MouseEvent, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

/** The bounce as the pill lands: a length both of its edges are moved by. */
export const navPillCss = [
  "@property --nav-pill-over{syntax:'<length>';inherits:false;initial-value:0px}",
  "@keyframes kolam-nav-pill-over{0%{--nav-pill-over:0px}30%{--nav-pill-over:var(--nav-pill-far)}62%{--nav-pill-over:calc(var(--nav-pill-far)*-0.38)}84%{--nav-pill-over:calc(var(--nav-pill-far)*0.12)}100%{--nav-pill-over:0px}}",
].join("");

/**
 * How far each edge of the pill is from the same edge of the row, by its reading side. It never
 * leaves the row: a pill that swings past the last link is pressed against the end.
 */
export const pillEdges = {
  "--nav-pill-from":
    "max(0px, var(--indicator-start) + var(--nav-pill-over) + var(--indicator-squash-now) * var(--indicator-squash-start, 0))",
  "--nav-pill-to":
    "max(0px, var(--indicator-end) - var(--nav-pill-over) + var(--indicator-squash-now) * var(--indicator-squash-end, 0))",
};

export const navPillStyles = tv({
  slots: {
    root: "group/nav relative flex w-fit max-w-full items-center rounded-full text-foreground",
    logo: "flex shrink-0 items-center",
    track: "relative min-w-0",
    list: "relative m-0 flex w-max list-none p-0",
    // Out of sight and out of the Tab order, but still there to be measured.
    folded: "invisible absolute start-0 top-0",
    link: [
      "relative flex cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-[number:var(--weight-control,500)] text-foreground no-underline",
      "[&_svg]:size-icon-md [&_svg]:shrink-0",
      "pointer-coarse:min-h-touch-min pointer-coarse:min-w-touch-min",
      focusRing,
    ],
    // The pill is a second copy of the whole row, light on dark, cut to the pill's shape. So the
    // label under it is light exactly where the pill is, however fast it goes.
    pill: [
      "pointer-events-none absolute inset-0 rounded-full bg-primary text-primary-foreground max-sm:hidden",
      "opacity-0 transition-opacity duration-(--duration-fast) data-[shown]:opacity-100",
      "forced-colors:hidden",
    ],
    dot: "pointer-events-none absolute start-1/2 bottom-1 size-1 -translate-x-1/2 rounded-full bg-current rtl:translate-x-1/2",
    menu: [
      "relative inline-flex cursor-pointer select-none items-center gap-2 rounded-full bg-transparent font-[number:var(--weight-control,500)] text-foreground transition-colors duration-(--duration-fast) hover:bg-hover aria-expanded:bg-muted",
      "[&_svg]:size-icon-md pointer-coarse:min-h-touch-min",
      focusRing,
    ],
    panel: [
      "absolute top-full left-0 z-(--z-dropdown,50) mt-2 min-w-[max(100%,14rem)] max-w-[calc(100vw-2rem)] rounded-[var(--overlay-radius,var(--radius-overlay))] p-1.5",
      "border-[length:var(--overlay-border-width,var(--border-width-surface,1px))] border-[color:var(--overlay-border-color,var(--border-color-surface,var(--border)))] bg-[var(--overlay-bg,var(--popover))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))] backdrop-filter-[var(--overlay-filter,none)]",
      "origin-top transition-[opacity,translate] duration-(--duration-base) ease-enter starting:opacity-0 motion-safe:starting:-translate-y-1",
      "group-data-[still]/nav:duration-(--duration-fast) group-data-[still]/nav:translate-y-0",
    ],
    panelList: "m-0 flex list-none flex-col gap-0.5 p-0",
    panelLink: [
      "flex min-h-10 items-center gap-2.5 rounded-control px-3 text-foreground text-sm no-underline hover:bg-hover aria-[current=page]:bg-muted aria-[current=page]:font-semibold [&_svg]:size-icon-md [&_svg]:text-muted-foreground",
      "pointer-coarse:min-h-touch-min",
      focusRing,
    ],
    fill: [
      // Its top is a wide dome, so it comes up like a swell and not like a shutter.
      "absolute inset-x-[-25%] top-0 h-[180%] translate-y-[62%] rounded-[50%_50%_0_0/34%_34%_0_0] bg-primary",
      "transition-[translate] duration-(--duration-slow) ease-standard group-data-[still]/nav:transition-none",
      "group-data-[lit]/link:-translate-y-[24%]",
    ],
    roll: "relative block overflow-hidden",
    label: [
      "flex items-center justify-center gap-2 transition-[translate,color] duration-(--nav-roll-time,var(--duration-slow)) ease-(--nav-roll,var(--ease-standard)) group-data-[still]/nav:transition-none",
      "group-data-[lit]/link:-translate-y-[130%]",
    ],
    second: [
      "absolute inset-0 flex translate-y-[130%] items-center justify-center gap-2 text-primary-foreground transition-[translate] duration-(--nav-roll-time,var(--duration-slow)) ease-(--nav-roll,var(--ease-standard)) group-data-[still]/nav:transition-none",
      "group-data-[lit]/link:translate-y-0",
    ],
  },
  variants: {
    style: {
      pill: {
        pill: [
          "[clip-path:inset(0_var(--nav-pill-right)_0_var(--nav-pill-left)_round_9999px)]",
          "[--nav-pill-left:var(--nav-pill-from)] [--nav-pill-right:var(--nav-pill-to)] rtl:[--nav-pill-left:var(--nav-pill-to)] rtl:[--nav-pill-right:var(--nav-pill-from)]",
          "data-[animate]:[transition-property:--indicator-start,--indicator-end,opacity] data-[animate]:[transition-duration:var(--indicator-start-time),var(--indicator-end-time),var(--duration-fast)] data-[animate]:[transition-delay:var(--indicator-start-delay,0s),var(--indicator-end-delay,0s),0s] data-[animate]:[transition-timing-function:var(--indicator-ease-now,var(--indicator-ease,var(--ease-standard)))]",
          "data-[moving]:[animation:kolam-indicator-squash_var(--duration-fast)_var(--ease-standard)_var(--indicator-duration,var(--duration-base)),kolam-nav-pill-over_var(--duration-slower)_var(--ease-standard)_calc(var(--indicator-duration,var(--duration-base))*0.7)]",
        ],
      },
      fill: { pill: "hidden", link: "group/link overflow-hidden" },
      gooey: {},
    },
    surface: {
      glass: {
        root: [
          "border-[length:var(--border-width-surface,1px)] border-[color:var(--float-border-color,var(--border-color-surface,var(--border)))] bg-[var(--float-bg,color-mix(in_oklab,var(--surface)_62%,transparent))] shadow-[shadow:var(--overlay-shadow,var(--shadow-overlay))]",
          "[-webkit-backdrop-filter:var(--float-filter,blur(var(--space-4))_saturate(1.6))] [backdrop-filter:var(--float-filter,blur(var(--space-4))_saturate(1.6))]",
          "[[data-transparency=reduce]_&]:bg-surface contrast-more:bg-surface",
        ],
      },
      solid: {
        root: "border-[length:var(--border-width-surface,1px)] border-[color:var(--border-color-surface,var(--border))] bg-surface",
      },
      plain: {},
    },
    size: {
      sm: {
        root: "gap-1 p-0.5",
        link: "h-8 px-3 text-xs",
        menu: "h-8 px-3 text-xs",
        logo: "ps-2 pe-2",
      },
      md: {
        root: "gap-1.5 p-1",
        link: "h-10 px-4 text-sm",
        menu: "h-10 px-4 text-sm",
        logo: "ps-3 pe-2",
      },
      lg: {
        root: "gap-2 p-1.5",
        link: "h-12 px-5 text-base",
        menu: "h-12 px-5 text-base",
        logo: "ps-4 pe-3",
      },
    },
    // Under 640 px the links are a plain list, so the current one has a ground of its own.
    copy: {
      true: { link: "pointer-events-none text-inherit" },
      false: { link: "max-sm:aria-[current=page]:bg-muted" },
    },
  },
  defaultVariants: { copy: false },
});

export interface NavPillLink {
  label: string;
  href: string;
  /** An icon before the label. */
  icon?: ReactNode;
}

export interface NavPillProps extends Omit<ComponentProps<"nav">, "style" | "children"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "river-stone"
   */
  preset?: "river-stone" | "shop-shutter" | "ghee-drop" | "rubber-ball" | "margin-note";
  /** The links, in order. */
  links: readonly NavPillLink[];
  /**
   * The `href` of the page the visitor is on, such as the router's path. Left out, the link picked
   * last is the current one, starting with the first.
   */
  current?: string;
  /** Called when a link is picked. Call `event.preventDefault()` to go there with a router. */
  onPick?: (link: NavPillLink, event: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * What the navigation is, for screen readers.
   * @default "Main"
   */
  label?: string;
  /**
   * A pill that slides, a fill that rises through each link while its label rolls over, or a pill
   * that flows between links like a liquid.
   * @default "pill"
   */
  style?: "pill" | "fill" | "gooey";
  /**
   * What the bar is made of, from the look's own tokens. `plain` has no bar.
   * @default "glass"
   */
  surface?: "glass" | "solid" | "plain";
  /** @default "md" */
  size?: "md" | "sm" | "lg";
  /**
   * How far it swings past its place as it lands, 0 to 1.
   * @default 0.3
   */
  bounce?: number;
  /**
   * How many drops the liquid pill breaks into when another link is picked. With 0 it only stretches.
   * @default 8
   */
  drops?: number;
  /**
   * Turns the links into a "Menu" button that opens the same list when they don't fit.
   * @default "auto"
   */
  collapse?: "auto" | "never";
  /**
   * The words on the button the links fold into.
   * @default "Menu"
   */
  menuLabel?: string;
  /** Something before the links, such as a logo. */
  logo?: ReactNode;
  /** Something after the links, such as a button. */
  action?: ReactNode;
}
