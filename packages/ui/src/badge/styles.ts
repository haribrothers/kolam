import { Children, type ComponentProps, isValidElement, type ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing, touchHitArea } from "../../system/control";

export const badgeStyles = tv({
  slots: {
    root: "inline-flex max-w-full shrink-0 items-center gap-1 whitespace-nowrap rounded-badge font-medium [&_svg]:size-3 [&_svg]:shrink-0",
    dot: "size-1.5 shrink-0 rounded-full bg-current",
    // The line is taller than the letters, or Safari cuts the tails off g, p and y.
    label: "truncate leading-4",
    remove: [
      "relative -me-1 inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-70",
      touchHitArea,
      "transition-opacity duration-(--duration-fast) ease-standard hover:opacity-100",
      "[&_svg]:size-2.5",
      focusRing,
    ],
  },
  variants: {
    // In a row with other things a badge keeps its width; with truncate it gives way to them, and
    // its label ends with an ellipsis.
    truncate: { true: { root: "min-w-0 shrink", label: "min-w-0" } },
    variant: {
      default: { root: "bg-primary text-primary-foreground" },
      secondary: { root: "bg-muted text-foreground" },
      outline: { root: "border border-border bg-transparent text-foreground" },
      accent: { root: "bg-accent-subtle text-accent-text" },
      info: { root: "bg-info-subtle text-info-text" },
      success: { root: "bg-success-subtle text-success-text" },
      warning: { root: "bg-warning-subtle text-warning-text" },
      danger: { root: "bg-danger-subtle text-danger-text" },
    },
    size: {
      sm: { root: "h-4.5 px-1.5 text-[0.6875rem] leading-none" },
      md: { root: "h-5 px-2 text-xs leading-none" },
    },
  },
  defaultVariants: { variant: "default", size: "md" },
});

export interface BadgeProps extends Omit<ComponentProps<"span">, "children"> {
  variant?:
    | "default"
    | "secondary"
    | "outline"
    | "accent"
    | "info"
    | "success"
    | "warning"
    | "danger";
  /** sm is 18 px tall, md 20 px. */
  size?: "sm" | "md";
  /** A small dot before the label, in the badge's colour ("Live", "Paused"). */
  dot?: boolean;
  /** Lets a long label, such as a file path, shrink to the room there is and end with an ellipsis. The whole label shows on hover. */
  truncate?: boolean;
  /** Shows a remove button named "Remove <label>" that calls this. */
  onRemove?: () => void;
  /** One or two words. A status badge always says its status in words, not only in colour. */
  children?: ReactNode;
}

/** The plain text inside a badge, for the remove button's name. */
export function textOf(node: ReactNode): string {
  let text = "";
  Children.forEach(node, (child) => {
    if (typeof child === "string" || typeof child === "number") text += child;
    else if (isValidElement(child))
      text += textOf((child.props as { children?: ReactNode }).children);
  });
  return text.trim();
}
