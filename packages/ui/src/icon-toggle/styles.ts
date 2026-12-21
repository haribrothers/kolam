import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import type { ColorToken, CssColor } from "../../system/color";

export const iconToggleStyles = tv({
  slots: {
    // A toggle that says it is on by its icon, not by a pressed background.
    root: "group/icon-toggle aria-pressed:bg-transparent aria-pressed:hover:bg-hover",
    stack: "relative grid place-items-center [&>*]:[grid-area:1/1]",
    outline: [
      // With reduced motion the icon changes at once.
      "text-muted-foreground transition-[opacity,color] duration-(--duration-fast) ease-standard in-data-still:transition-none",
      "group-hover/icon-toggle:text-foreground group-aria-pressed/icon-toggle:opacity-0",
    ],
    // The filled copy: the accent over its own outline.
    filled: [
      "text-(--k-fill) opacity-0 [&_svg]:fill-current",
      "group-aria-pressed/icon-toggle:opacity-100",
    ],
    burst: "pointer-events-none absolute inset-0 overflow-visible",
    label: "",
  },
  variants: {
    size: {
      sm: { stack: "size-4 [&_svg]:size-4" },
      md: { stack: "size-5 [&_svg]:size-5" },
      lg: { stack: "size-6 [&_svg]:size-6" },
    },
  },
  defaultVariants: { size: "md" },
});

export interface IconToggleProps
  extends Omit<ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "color"> {
  /**
   * Ready-made settings by name. Any prop set beside it wins over the preset's own.
   * @default "like"
   */
  preset?: "like" | "follow" | "favourite" | "save";
  /**
   * The icon: a heart, a bell, a star or a bookmark.
   * @default "heart"
   */
  icon?: "heart" | "bell" | "star" | "bookmark";
  /**
   * What it does, its name for screen readers. It stays the same on and off. By default it goes
   * with the icon: Like, Follow, Favourite or Save.
   * @default "Like"
   */
  label?: string;
  /**
   * Bursts a ring of dots round the icon as it turns on.
   * @default true
   */
  burst?: boolean;
  /**
   * The colour the icon fills with: a theme colour, or any CSS colour.
   * @default "accent"
   */
  color?: ColorToken | CssColor;
  /**
   * 16, 20 or 24 px icons.
   * @default "md"
   */
  size?: "sm" | "md" | "lg";
  /**
   * Shows the label beside the icon instead of only naming it.
   * @default false
   */
  showLabel?: boolean;
  /** On or off, when you control it. */
  pressed?: boolean;
  /** On or off at first, when it keeps its own state. */
  defaultPressed?: boolean;
  /** Called with the new state when the person switches it. */
  onPressedChange?: (pressed: boolean) => void;
}
