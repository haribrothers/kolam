import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const alertStyles = tv({
  slots: {
    root: "relative flex w-full items-start gap-3 rounded-control px-4 py-3 text-foreground text-sm",
    icon: "mt-0.5 flex size-icon-md shrink-0 [&_svg]:size-full",
    body: "flex min-w-0 flex-1 flex-col gap-0.5",
    title: "font-medium",
    description: "text-foreground",
    action: "mt-2 flex flex-wrap items-center gap-2",
    dismiss: [
      "-me-1 inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-badge text-muted-foreground",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "pointer-coarse:size-touch-min [&_svg]:size-icon-sm",
      focusRing,
    ],
  },
  variants: {
    variant: {
      info: { root: "bg-info-subtle", icon: "text-info-text", title: "text-info-text" },
      accent: { root: "bg-accent-subtle", icon: "text-accent-text", title: "text-accent-text" },
      success: {
        root: "bg-success-subtle",
        icon: "text-success-text",
        title: "text-success-text",
      },
      warning: {
        root: "bg-warning-subtle",
        icon: "text-warning-text",
        title: "text-warning-text",
      },
      danger: { root: "bg-danger-subtle", icon: "text-danger-text", title: "text-danger-text" },
    },
  },
  defaultVariants: { variant: "info" },
});

export interface AlertProps extends Omit<ComponentProps<"div">, "title" | "children" | "role"> {
  variant?: "info" | "accent" | "success" | "warning" | "danger";
  /**
   * Sets role="alert" so screen readers interrupt with it. Only for something new and urgent;
   * a static note has no role.
   */
  urgent?: boolean;
  /** The headline, such as "Payment failed". */
  title?: ReactNode;
  /** A button or link under the description, such as "Manage seats". It is a normal Tab stop. */
  action?: ReactNode;
  /** Shows a Dismiss button that calls this. */
  onDismiss?: () => void;
  /** The description: what happened and what to do next. */
  children?: ReactNode;
}
