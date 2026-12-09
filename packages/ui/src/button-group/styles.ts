import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const buttonGroupStyles = tv({
  base: "inline-flex w-fit items-stretch [&>*]:relative [&>*:focus-visible]:z-10 [&>[data-state-focus]]:z-10",
  variants: {
    orientation: {
      horizontal: "flex-row",
      vertical: "flex-col",
    },
    attached: {
      true: "",
      false: "gap-2",
    },
  },
  compoundVariants: [
    {
      orientation: "horizontal",
      attached: true,
      class: [
        "[&>*]:rounded-none",
        "[&>*:first-child]:rounded-s-[var(--button-radius,var(--radius-control))]",
        "[&>*:last-child]:rounded-e-[var(--button-radius,var(--radius-control))]",
        "[&>*:not(:first-child)]:-ms-px",
        "[&>*+*:not([class*=border]):not(:focus-visible)]:shadow-[shadow:var(--button-group-divider,inset_1px_0_0_color-mix(in_oklab,currentColor_25%,transparent))]",
        // The divider sits on the start edge of each button after the first.
        "rtl:[&>*+*:not([class*=border]):not(:focus-visible)]:shadow-[shadow:var(--button-group-divider-rtl,inset_-1px_0_0_color-mix(in_oklab,currentColor_25%,transparent))]",
      ],
    },
    {
      orientation: "vertical",
      attached: true,
      class: [
        "[&>*]:rounded-none",
        "[&>*:first-child]:rounded-t-[var(--button-radius,var(--radius-control))]",
        "[&>*:last-child]:rounded-b-[var(--button-radius,var(--radius-control))]",
        "[&>*:not(:first-child)]:-mt-px",
        "[&>*+*:not([class*=border]):not(:focus-visible)]:shadow-[shadow:var(--button-group-divider-vertical,inset_0_1px_0_color-mix(in_oklab,currentColor_25%,transparent))]",
      ],
    },
  ],
  defaultVariants: { orientation: "horizontal", attached: false },
});

export interface ButtonGroupProps extends Omit<ComponentProps<"div">, "role"> {
  orientation?: "horizontal" | "vertical";
  /** Joins the buttons into one control: square inner corners, shared borders. */
  attached?: boolean;
  /** Names the group for assistive technology, such as "Message actions". */
  "aria-label": string;
}

export interface ButtonGroupMenuProps {
  /** Names the menu button, such as "More publish options". */
  label: string;
  /** The look of the menu button; match the action beside it. */
  variant?: "default" | "secondary" | "outline" | "ghost" | "destructive";
  /** How the menu lines up with the group. */
  align?: "start" | "center" | "end";
  /** Opens the menu at first, such as in a picture of the open state. */
  defaultOpen?: boolean;
  /** Where the menu renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** The menu's items: the same items a dropdown menu takes. */
  children: ReactNode;
}
