import type { HTMLAttributes, KeyboardEvent, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const contextMenuStyles = tv({
  slots: {
    area: "[-webkit-touch-callout:none]",
  },
});

export interface ContextMenuProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children" | "onContextMenu"> {
  /** The menu's items: the same items a dropdown menu takes. */
  items: ReactNode;
  onOpenChange?: (open: boolean) => void;
  /** Where the menu renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Classes for the area that opens the menu. */
  className?: string;
  /** The area to right-click or long-press. */
  children?: ReactNode;
}

/** How long a touch has to stay down before the menu opens, in milliseconds. */
export const longPressDelay = 500;

/**
 * Shift + F10 and the Menu key open the menu at the focused element, the way a right-click opens
 * it at the pointer: they fire a contextmenu event at the element's lower left corner.
 */
export function openFromKeyboard(event: KeyboardEvent<HTMLElement>) {
  const isMenuKey = event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey);
  if (!isMenuKey || event.defaultPrevented) return;
  event.preventDefault();
  const target = event.target as HTMLElement;
  const box = target.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent("contextmenu", {
      bubbles: true,
      cancelable: true,
      clientX: box.left,
      clientY: box.bottom,
      button: 2,
    }),
  );
}
