import type { ComponentProps, ReactElement, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";
import {
  controlHeight,
  disabledControl,
  focusRingLayered,
  touchTarget,
} from "../../system/control";
import { pressScale, pressTransition } from "../../system/motion";

/**
 * The resting shadow from --button-shadow, swapped for --button-press-shadow while pressed, when
 * the button also moves by --button-press-x and --button-press-y. All are none unless a look sets
 * them. Pressing only changes variables, so a shadow or translate class given to one button stays
 * in every state; the move needs --button-press-y (x is 0 unless set).
 */
const buttonDepth =
  "shadow-[shadow:var(--button-current-shadow,var(--button-shadow,0_0_#0000))] active:[--button-current-shadow:var(--button-press-shadow)] active:[transform:translate(var(--button-press-x,0px),var(--button-press-y))]";

export const buttonStyles = tv({
  base: [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap text-sm",
    // Weight from the button and control tokens; case and tracking follow the parent until set.
    "font-[number:var(--button-weight,var(--weight-control,500))] [text-transform:var(--button-case)] tracking-[var(--button-tracking)]",
    "rounded-[var(--button-radius,var(--radius-control))]",
    // Colours change at --duration-fast; pressed, it scales to --press-scale (1, none, by default).
    pressTransition,
    pressScale,
    // The state layer: the text colour over the fill at --state-hover-opacity on hover and
    // --state-press-opacity while pressed. Both are 0 until a look sets them, so no layer shows.
    // It is the ::before element: ::after is the 44 px touch area some buttons take.
    "before:pointer-events-none before:absolute before:inset-0 before:rounded-[inherit] before:bg-current before:opacity-0 before:transition-opacity before:duration-(--duration-fast) before:ease-standard",
    "hover:before:opacity-[var(--state-hover-opacity,0)] active:before:opacity-[var(--state-press-opacity,0)]",
    "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
    "aria-busy:cursor-progress",
    // The focus ring joins the button's shadow in one box-shadow list.
    focusRingLayered,
    disabledControl,
    touchTarget,
  ],
  variants: {
    variant: {
      default: [
        "border-[length:var(--button-border-width,0px)] border-[color:var(--button-border-color,transparent)]",
        buttonDepth,
        "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
      ],
      secondary: [
        "border-[length:var(--button-border-width,0px)] border-[color:var(--button-border-color,transparent)]",
        buttonDepth,
        "bg-muted text-foreground hover:bg-muted-hover active:bg-muted-hover",
      ],
      outline: [
        "border-[length:var(--button-border-width,var(--border-width-control,1px))] border-[color:var(--button-border-color,var(--border-color-control,var(--input)))]",
        buttonDepth,
        "bg-[var(--button-outline-bg,var(--surface))] text-foreground hover:bg-hover active:bg-hover",
      ],
      ghost: "bg-transparent text-foreground shadow-none hover:bg-hover active:bg-hover",
      destructive: [
        "border-[length:var(--button-border-width,0px)] border-[color:var(--button-border-color,transparent)]",
        buttonDepth,
        "bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover",
      ],
      link: "bg-transparent px-0 text-accent-text underline underline-offset-4 shadow-none before:hidden hover:no-underline",
    },
    size: {
      sm: `${controlHeight.sm} px-3`,
      md: `${controlHeight.md} px-4`,
      lg: `${controlHeight.lg} px-5 text-base`,
      icon: `${controlHeight.md} w-control px-0`,
    },
  },
  compoundVariants: [{ variant: "link", class: "px-0" }],
  defaultVariants: { variant: "default", size: "md" },
});

export type ButtonVariants = VariantProps<typeof buttonStyles>;

export interface ButtonProps extends Omit<ComponentProps<"button">, "children"> {
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive" | "link";
  size?: "sm" | "md" | "lg" | "icon";
  /** Shows the spinner, keeps the width, sets aria-busy and ignores clicks while true. */
  loading?: boolean;
  /** Icon before the label. */
  startIcon?: ReactNode;
  /** Icon after the label. */
  endIcon?: ReactNode;
  /** Base UI: render as another element, such as `render={<a href="/docs" />}`. */
  render?: ReactElement;
  /** Radix variant only: render the single child element with the button's props and styles. */
  asChild?: boolean;
  children?: ReactNode;
}
