import type { ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const menubarStyles = tv({
  slots: {
    root: "flex w-fit items-center gap-0.5 rounded-control",
    trigger: [
      "inline-flex h-7 cursor-default select-none items-center rounded-badge px-2.5 text-foreground text-sm outline-none",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover data-highlighted:bg-hover",
      "data-popup-open:bg-hover data-[state=open]:bg-hover",
      "data-disabled:pointer-events-none data-disabled:text-faint-foreground",
      "pointer-coarse:min-h-touch-min",
      focusRing,
    ],
  },
});

export interface MenubarMenu {
  /** The menu's name in the bar, such as "Edit". */
  label: string;
  /** Its items: the same items a dropdown menu takes. */
  items: ReactNode;
}

export interface MenubarProps {
  /** The menus, left to right. */
  menus: MenubarMenu[];
  /** The label of the menu that is open at first. */
  defaultValue?: string;
  /** Names the bar, such as "Editor". */
  "aria-label"?: string;
  /** Where menus render. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  className?: string;
}
