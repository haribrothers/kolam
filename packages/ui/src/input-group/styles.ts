import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";
import { controlHeight, touchTarget } from "../../system/control";

export const inputGroupStyles = tv({
  slots: {
    root: [
      "flex w-full min-w-0 items-stretch rounded-control border border-input bg-surface text-foreground text-sm",
      "hover:border-input-hover focus-within:border-ring focus-within:shadow-focus-halo",
      "has-aria-invalid:border-danger has-aria-invalid:shadow-invalid-halo",
      "has-disabled:pointer-events-none has-disabled:opacity-(--opacity-disabled)",
      "transition-[border-color,box-shadow] duration-(--duration-fast) ease-standard",
      touchTarget,
    ],
    input: [
      "h-full min-w-0 flex-1 bg-transparent px-3 text-foreground outline-none",
      "placeholder:text-placeholder disabled:cursor-not-allowed",
    ],
  },
  variants: {
    size: {
      sm: { root: controlHeight.sm },
      md: { root: controlHeight.md },
      lg: { root: `${controlHeight.lg} text-base` },
    },
    start: {
      none: {},
      text: {},
      element: { input: "ps-2" },
    },
    end: {
      none: {},
      text: {},
      element: { input: "pe-2" },
    },
  },
  defaultVariants: { size: "md", start: "none", end: "none" },
});

/** The look of one addon: text sits on a muted segment; icons, hints and buttons sit inline. */
export const addonStyles = tv({
  base: "flex shrink-0 select-none items-center whitespace-nowrap",
  variants: {
    kind: {
      text: "bg-muted px-3 text-muted-foreground",
      element: [
        "gap-1 text-muted-foreground [&_svg]:size-icon-md [&_svg]:shrink-0",
        "has-[>button]:p-0 [&>button]:h-full [&>button]:min-h-0",
      ],
    },
    side: {
      start: "",
      end: "",
    },
  },
  compoundVariants: [
    {
      kind: "text",
      side: "start",
      class: "rounded-s-[inherit] border-input border-e",
    },
    { kind: "text", side: "end", class: "rounded-e-[inherit] border-input border-s" },
    { kind: "element", side: "start", class: "ps-3" },
    {
      kind: "element",
      side: "end",
      class: "rounded-e-[inherit] pe-3 [&>button]:rounded-s-none [&>button]:rounded-e-[inherit]",
    },
  ],
});

export interface InputGroupProps extends Omit<ComponentProps<"input">, "size"> {
  /** Text, an icon or a button before the input, such as "https://" or "₹". */
  start?: ReactNode;
  /** Text, an icon, a shortcut hint or a button after the input, such as ".dev" or "Invite". */
  end?: ReactNode;
  /** Height: sm 32 px, md follows the density, lg 44 px. */
  size?: "sm" | "md" | "lg";
  /**
   * Adds the start addon to the input's accessible name. Use it when the addon changes the
   * meaning, like a currency ("₹"); leave decorative addons ("https://") out.
   */
  startInName?: boolean;
  /** Adds the end addon to the input's accessible name, such as "per month". */
  endInName?: boolean;
  /** Marks the input invalid (aria-invalid and the danger border on the group). */
  invalid?: boolean;
}
