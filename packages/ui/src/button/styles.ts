import type { ComponentProps, ReactElement, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";
import { controlHeight, disabledControl, focusRing, touchTarget } from "../../system/control";
import { pressScale, pressTransition } from "../../system/motion";

export const buttonStyles = tv({
  base: [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap font-medium text-sm",
    "rounded-[var(--button-radius,var(--radius-control))]",
    // Colours change at --duration-fast; pressed, it scales to --press-scale (1, none, by default).
    pressTransition,
    pressScale,
    "[&_svg]:size-icon-sm [&_svg]:shrink-0 [&_svg]:pointer-events-none",
    "aria-busy:cursor-progress",
    focusRing,
    disabledControl,
    touchTarget,
  ],
  variants: {
    variant: {
      default: "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
      secondary: "bg-muted text-foreground hover:bg-muted-hover active:bg-muted-hover",
      outline: "border border-input bg-surface text-foreground hover:bg-hover active:bg-hover",
      ghost: "bg-transparent text-foreground hover:bg-hover active:bg-hover",
      destructive: "bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover",
      link: "bg-transparent px-0 text-accent-text underline underline-offset-4 hover:no-underline",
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
