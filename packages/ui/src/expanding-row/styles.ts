import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const expandingRowStyles = tv({
  slots: {
    // Pictures are measured against it, so they keep their size while a panel changes its own.
    root: "relative w-full [container-type:size]",
    list: "m-0 flex size-full list-none p-0 [--row-side:1] rtl:[--row-side:-1]",
    panel: [
      "group/panel relative min-h-0 min-w-0 shrink-0 grow-0 overflow-hidden bg-muted",
      "transition-[flex-basis] duration-(--duration-slow) ease-standard motion-reduce:transition-none",
      "has-[>button:focus-visible]:shadow-focus-ring",
    ],
    picture: [
      "pointer-events-none absolute top-1/2 left-1/2 block max-w-none object-cover",
      "transition-[transform,filter] duration-(--duration-slow) ease-standard motion-reduce:transition-none",
    ],
    // Keeps the words readable on any picture.
    shade: "pointer-events-none absolute inset-0 from-media-ground/90 via-media-ground/60",
    button: "absolute inset-0 size-full cursor-pointer outline-none",
    label: [
      "pointer-events-none absolute whitespace-nowrap font-medium text-(--media-foreground) text-sm",
      "transition-opacity duration-(--duration-base) ease-standard motion-reduce:transition-none",
      // It waits for the panel to close before it comes back, and goes at once.
      "group-not-data-open/panel:delay-(--duration-base) group-data-open/panel:opacity-0 group-data-open/panel:duration-(--duration-fast)",
    ],
    caption: [
      "pointer-events-none invisible absolute bottom-0 left-0 flex flex-col items-start gap-1 p-5 text-(--media-foreground) opacity-0 rtl:right-0 rtl:left-auto",
      "translate-y-3 transition-[opacity,transform,visibility] duration-(--duration-fast) ease-standard motion-reduce:transition-none",
      // It comes in once the panel is nearly wide, and goes as soon as the panel starts to close.
      "group-data-open/panel:visible group-data-open/panel:translate-y-0 group-data-open/panel:opacity-100",
      "group-data-open/panel:delay-[calc(var(--duration-slow)*0.65)] group-data-open/panel:duration-(--duration-slow)",
    ],
    title: "m-0 font-semibold text-lg leading-tight",
    text: "m-0 text-sm opacity-90",
    link: "pointer-events-auto mt-1 inline-flex min-h-6 items-center rounded-control font-medium text-sm underline underline-offset-4 outline-none focus-visible:shadow-focus-ring pointer-coarse:min-h-touch-min",
  },
  variants: {
    orientation: {
      // Under 640 px there is no room side by side, so the panels go one above another.
      horizontal: {
        root: "h-96 max-sm:h-130",
        list: "flex-row max-sm:flex-col",
        picture: [
          "h-full w-[calc(var(--row-open)*1cqw+2px)] max-sm:h-[calc(var(--row-open)*1cqh+2px)] max-sm:w-full",
          "transform-[translate(calc(-50%+var(--row-shift)*var(--row-side)),-50%)] max-sm:transform-[translate(-50%,calc(-50%+var(--row-shift)))]",
        ],
        panel:
          "basis-[calc(var(--panel-share)*1cqw-var(--panel-less))] max-sm:basis-[calc(var(--panel-share)*1cqh-var(--panel-less))]",
        shade: [
          "bg-gradient-to-t via-30% to-65% to-transparent",
          "max-sm:bg-gradient-to-r max-sm:via-55% max-sm:to-100% max-sm:to-media-ground/10 max-sm:rtl:bg-gradient-to-l",
        ],
        label: [
          "bottom-5 left-1/2 -translate-x-1/2 rotate-180 [writing-mode:vertical-rl]",
          "max-sm:top-1/2 max-sm:bottom-auto max-sm:left-5 max-sm:translate-x-0 max-sm:rtl:right-5 max-sm:rtl:left-auto max-sm:-translate-y-1/2 max-sm:rotate-0 max-sm:[writing-mode:horizontal-tb]",
        ],
        caption: "max-w-full w-[calc(var(--row-open)*1cqw)] max-sm:w-full",
      },
      vertical: {
        root: "h-130",
        list: "flex-col",
        picture:
          "h-[calc(var(--row-open)*1cqh+2px)] w-full transform-[translate(-50%,calc(-50%+var(--row-shift)))]",
        panel: "basis-[calc(var(--panel-share)*1cqh-var(--panel-less))]",
        shade: "bg-gradient-to-r via-55% to-100% to-media-ground/10 rtl:bg-gradient-to-l",
        label: "start-5 top-1/2 -translate-y-1/2",
        caption: "w-full",
      },
    },
    greyscale: { true: { picture: "grayscale group-data-open/panel:grayscale-0" } },
    still: {
      true: {
        panel: "transition-none",
        picture: "transition-none",
        label: "transition-none",
        caption: "transition-none",
      },
    },
  },
});

/** One panel of the row. */
export interface ExpandingRowItem {
  /** The picture's address. */
  src: string;
  /** What the picture shows, for people who can't see it. */
  alt: string;
  /** The caption's title, which also names the panel. */
  title: string;
  /** The line under the title. */
  text?: string;
  /** The short label on the slim panel; `title` where it has none. */
  label?: string;
  /** Adds a link to the caption. */
  href?: string;
  /** The link's words, such as "See the house". */
  action?: string;
}

export interface ExpandingRowProps
  extends Omit<ComponentProps<"div">, "children" | "onChange" | "defaultValue"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "temple-pillars"
   */
  preset?: "temple-pillars" | "old-shutters" | "long-shelves" | "paper-tabs";
  /** The panels, in order. */
  items: readonly ExpandingRowItem[];
  /** What the panels are, for screen readers. */
  label?: string;
  /**
   * What widens a panel with a mouse. A tap and keyboard focus always do.
   * @default "hover"
   */
  trigger?: "hover" | "click";
  /**
   * Which way the panels go. Under 640 px they always go one above another.
   * @default "horizontal"
   */
  orientation?: "horizontal" | "vertical";
  /**
   * How much of the row the wide panel takes, in percent.
   * @default 52
   */
  expandTo?: number;
  /**
   * The panel that is wide at the start, from 0.
   * @default 0
   */
  defaultOpen?: number;
  /**
   * The space between panels, in px.
   * @default 8
   */
  gap?: number;
  /**
   * The corners of a panel, in px.
   * @default 16
   */
  radius?: number;
  /**
   * How far a picture slides against its panel's edge as the panel widens, 0 to 1.
   * @default 0.5
   */
  parallax?: number;
  /**
   * Shows a short label on the slim panels.
   * @default true
   */
  labels?: boolean;
  /**
   * Shows the slim panels without colour.
   * @default false
   */
  greyscale?: boolean;
  /** Called with a panel's number, from 0, when it widens. */
  onChange?: (open: number) => void;
}
