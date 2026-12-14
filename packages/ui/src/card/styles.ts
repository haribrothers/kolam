import type { ComponentProps, ReactElement, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

/**
 * Flat style: surface, a 1 px border, card corners and no shadow, each read from the card tokens
 * (--card-radius, --card-border-width, --card-border-color, --card-bg, --card-shadow, --card-filter)
 * so a look restyles every card. Inside the inset layout style
 * the card drops its border and takes the larger corners, floating on the tinted ground.
 * Padding follows the density through --card-padding unless a size is set.
 */
export const cardStyles = tv({
  slots: {
    root: [
      "relative isolate flex min-w-0 flex-col gap-4 p-(--card-pad) text-foreground text-sm",
      "rounded-[var(--card-radius,var(--radius-card))] border-[length:var(--card-border-width,var(--border-width-surface,1px))] border-[color:var(--card-border-color,var(--border-color-surface,var(--border)))]",
      "bg-[var(--card-bg,var(--surface))] shadow-[shadow:var(--card-shadow,0_0_#0000)] backdrop-filter-[var(--card-filter,none)]",
      "inset:rounded-3xl inset:border-0",
    ],
    link: ["absolute inset-0 rounded-[inherit]", focusRing],
    header: [
      "grid auto-rows-min grid-cols-[1fr_auto] items-start gap-x-3 gap-y-1",
      "*:col-start-1 *:data-[slot=card-action]:col-start-2 *:data-[slot=card-action]:row-span-2 *:data-[slot=card-action]:row-start-1",
    ],
    title: "font-semibold text-base text-foreground leading-snug",
    description: "text-muted-foreground text-sm",
    action: "flex items-center gap-2 self-start",
    content: "flex flex-col gap-3",
    footer: "flex flex-wrap items-center gap-2",
    media: [
      "-mx-(--card-pad) overflow-hidden",
      "first:-mt-(--card-pad) first:rounded-t-[inherit]",
      "[[data-slot=card-link]+&]:-mt-(--card-pad) [[data-slot=card-link]+&]:rounded-t-[inherit]",
      "[&>img]:block [&>img]:w-full [&>img]:object-cover",
    ],
  },
  variants: {
    padding: {
      default: { root: "[--card-pad:var(--card-padding)]" },
      sm: { root: "[--card-pad:--spacing(3)]" },
      md: { root: "[--card-pad:--spacing(4)]" },
      lg: { root: "[--card-pad:--spacing(6)]" },
    },
    variant: {
      default: {},
      interactive: {
        root: [
          "cursor-pointer transition-colors duration-(--duration-fast) ease-standard hover:border-input-hover inset:hover:bg-hover",
        ],
      },
    },
    selected: {
      true: { root: "ring-[1.5px] ring-primary" },
    },
    // A linked card is one link that covers it; buttons and fields inside sit above the link,
    // so they keep their own clicks and Tab stops.
    linked: {
      true: {
        root: "[&_:is(a,button,input,select,textarea,label,[tabindex]):not([data-slot=card-link])]:relative [&_:is(a,button,input,select,textarea,label,[tabindex]):not([data-slot=card-link])]:z-1",
      },
    },
    focusable: {
      true: { root: focusRing },
    },
  },
  defaultVariants: { padding: "default", variant: "default" },
});

export interface CardProps extends Omit<ComponentProps<"div">, "children"> {
  /** Interactive cards respond to hover. Flat or inset comes from the layout style, never a prop. */
  variant?: "default" | "interactive";
  /** Draws a 1.5 px primary ring around the card. */
  selected?: boolean;
  /** sm 12 · md 16 · lg 24 px. Without it the padding follows the density (--card-padding). */
  padding?: "sm" | "md" | "lg";
  /** Makes the whole card one link, named by its title; inner buttons stay separate Tab stops. */
  href?: string;
  /** Renders the card as another element, such as `render={<article />}`. */
  render?: ReactElement;
  /** Radix variant only: render the single child element with the card's props and styles. */
  asChild?: boolean;
  children?: ReactNode;
}

export interface CardPartProps extends ComponentProps<"div"> {
  /** Renders the part as another element, such as `render={<h2 />}` for the title. */
  render?: ReactElement;
}
