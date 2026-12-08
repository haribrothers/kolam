import type { ComponentProps, ReactElement, ReactNode } from "react";
import { tv, type VariantProps } from "tailwind-variants";
import { controlHeight, disabledControl, focusRing, touchTarget } from "../../system/control";

export const buttonStyles = tv({
  base: [
    "relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-2 whitespace-nowrap text-sm",
    "[font-weight:var(--button-weight,var(--weight-control,500))] [text-transform:var(--button-case,none)] [letter-spacing:var(--button-tracking,normal)]",
    "rounded-[var(--button-radius,var(--radius-control))] transition-[color,background-color,border-color,box-shadow,translate] duration-(--duration-fast) ease-standard",
    // Look tokens: a border on every filled variant, a resting shadow, a press offset and a state layer.
    "[border-width:var(--button-border-width,0px)] [border-color:var(--button-border-color,transparent)]",
    "shadow-[var(--button-shadow,0_0_#0000)] active:shadow-[var(--button-press-shadow,var(--button-shadow,0_0_#0000))]",
    "active:[translate:var(--button-press-x,0px)_var(--button-press-y,0px)]",
    "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:bg-current after:opacity-0 after:transition-opacity after:duration-(--duration-fast)",
    "hover:after:[opacity:var(--state-hover-opacity,0)] active:after:[opacity:var(--state-press-opacity,0)]",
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
      outline: [
        "[border-width:var(--button-border-width,var(--border-width-control,1px))] [border-color:var(--button-border-color,var(--border-color-control,var(--input)))]",
        "[background-color:var(--button-outline-bg,var(--surface))] text-foreground hover:bg-hover active:bg-hover",
      ],
      ghost:
        "[border-width:0px] shadow-none active:shadow-none active:[translate:0] bg-transparent text-foreground hover:bg-hover active:bg-hover",
      destructive: "bg-danger text-danger-foreground hover:bg-danger-hover active:bg-danger-hover",
      link: "[border-width:0px] shadow-none active:shadow-none active:[translate:0] bg-transparent px-0 text-accent-text underline underline-offset-4 hover:no-underline after:hidden",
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
