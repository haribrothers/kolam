import { createContext, type ReactElement, type ReactNode, useSyncExternalStore } from "react";
import { tv } from "tailwind-variants";
import { overlayRadius, overlaySurface } from "../../system/control";
import { overlayEnter } from "../../system/motion";
import { isApplePlatform } from "../kbd";

export const dropdownMenuStyles = tv({
  slots: {
    // On the modal layer, so a menu opened from a dialog, sheet or drawer stacks above it.
    positioner: "z-(--z-modal) outline-none",
    // Enters with a fade, growing from --overlay-enter-scale (94 %) and sliding --overlay-enter-y
    // (4 px) away from the trigger; it leaves with a plain fade.
    popup: [
      "z-(--z-modal) flex min-w-45 max-w-(--available-width) flex-col overflow-y-auto overscroll-contain p-1 text-foreground text-sm outline-none data-[glide]:relative data-[glide]:isolate",
      overlayRadius,
      overlaySurface,
      overlayEnter,
    ],
    // Under 640 px a dropdown leaves its trigger and docks to the bottom of the screen as a drawer.
    drawerPositioner:
      "max-sm:fixed! max-sm:inset-x-0! max-sm:top-auto! max-sm:bottom-0! max-sm:transform-none!",
    drawerPopup: [
      "max-sm:w-full! max-sm:min-w-0! max-sm:max-w-none! max-sm:max-h-[70vh]! max-sm:rounded-b-none max-sm:border-x-0 max-sm:border-b-0 max-sm:px-2 max-sm:pt-2 max-sm:pb-[max(--spacing(4),env(safe-area-inset-bottom))]",
      "max-sm:shadow-[shadow:var(--overlay-scrim-shadow,0_0_0_100vmax_var(--scrim))]",
      "max-sm:before:mx-auto max-sm:before:mb-2 max-sm:before:block max-sm:before:h-1 max-sm:before:w-10 max-sm:before:shrink-0 max-sm:before:rounded-full max-sm:before:bg-border",
    ],
    item: [
      "relative flex w-full min-w-0 cursor-default select-none items-center gap-2 rounded-badge px-2 py-1.5 text-start text-sm no-underline outline-none",
      "transition-colors duration-(--duration-fast) ease-standard",
      "data-highlighted:bg-hover in-data-[glide]:data-highlighted:bg-transparent data-disabled:pointer-events-none data-disabled:text-faint-foreground",
      "data-popup-open:bg-hover data-[state=open]:bg-hover",
      "max-sm:min-h-touch-min",
    ],
    destructive: "text-danger-text data-highlighted:text-danger-text",
    checkable: "ps-8",
    indicator:
      "absolute start-2 flex size-icon-sm items-center justify-center text-foreground [&_svg]:size-full",
    icon: "flex size-icon-sm shrink-0 items-center justify-center text-muted-foreground in-data-disabled:text-faint-foreground [&_svg]:size-full",
    destructiveIcon: "text-danger-text",
    label: "min-w-0 flex-1 truncate",
    chevron:
      "ms-auto flex size-icon-sm shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-full",
    shortcut:
      "ms-auto flex shrink-0 items-center ps-4 in-data-disabled:[&_[data-slot=kbd-key]]:text-faint-foreground",
    groupLabel: "px-2 pt-1.5 pb-1 text-muted-foreground text-xs",
    separator: "-mx-1 my-1 h-px shrink-0 bg-border",
    // A submenu always stacks above the menu that opened it, whichever renders first.
    subLayer: "z-[calc(var(--z-modal)+1)]!",
  },
});

/** Which kind of menu the items sit in, so one set of items serves dropdown, context and bar menus. */
export type MenuKind = "dropdown" | "context" | "menubar";
export const MenuKindContext = createContext<MenuKind>("dropdown");

/** Where submenus render: the same place as the menu that opened them. */
export const MenuContainerContext = createContext<HTMLElement | null | undefined>(undefined);

export interface DropdownMenuProps {
  /** The element that opens the menu, such as `<Button variant="outline">Options</Button>`. */
  trigger: ReactElement;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** How the menu lines up with its trigger. */
  align?: "start" | "center" | "end";
  /** Which side of the trigger the menu opens on. */
  side?: "top" | "right" | "bottom" | "left";
  /** Where the menu renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /**
   * While open, the page doesn't scroll and a click outside only closes the menu (default true).
   * False leaves the page usable, for a menu shown open as a sample.
   */
  modal?: boolean;
  /** Classes for the menu popup. */
  className?: string;
  /** Items, groups, separators and submenus. */
  children?: ReactNode;
}

export interface DropdownMenuItemProps {
  children: ReactNode;
  /** An icon before the label. */
  icon?: ReactNode;
  /**
   * A keyboard shortcut shown at the end, with keys joined by "+", such as "Mod+D" or "F2". "Mod"
   * shows ⌘ on Apple devices and Ctrl elsewhere.
   */
  shortcut?: string;
  /** Destructive items show in the danger colour; put them last, after a separator. */
  variant?: "default" | "destructive";
  disabled?: boolean;
  /** Turns the item into a link to this address. */
  href?: string;
  /** The text typing matches, when the label is not plain text. */
  label?: string;
  className?: string;
}

export interface DropdownMenuCheckboxItemProps {
  children: ReactNode;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  shortcut?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export interface DropdownMenuRadioGroupProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** A heading shown above the options. */
  label?: ReactNode;
  children: ReactNode;
}

export interface DropdownMenuRadioItemProps {
  value: string;
  children: ReactNode;
  shortcut?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export interface DropdownMenuGroupProps {
  /** A heading shown above the group's items, which also names the group. */
  label?: ReactNode;
  children: ReactNode;
  className?: string;
}

export interface DropdownMenuSubProps {
  /** The text of the item that opens the submenu. */
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
  /** Opens the submenu at first, such as in a picture of the open state. */
  defaultOpen?: boolean;
  /** The submenu's items. */
  children: ReactNode;
  className?: string;
}

export interface DropdownMenuSeparatorProps {
  className?: string;
}

const ariaNames: Record<string, [mac: string, other: string]> = {
  mod: ["Meta", "Control"],
  meta: ["Meta", "Meta"],
  cmd: ["Meta", "Meta"],
  ctrl: ["Control", "Control"],
  control: ["Control", "Control"],
  alt: ["Alt", "Alt"],
  option: ["Alt", "Alt"],
  shift: ["Shift", "Shift"],
  backspace: ["Backspace", "Backspace"],
  delete: ["Delete", "Delete"],
  enter: ["Enter", "Enter"],
  escape: ["Escape", "Escape"],
};

/** The keys of a shortcut such as "Mod+Shift+Z", one per key cap: Mod, Shift, Z. */
export function shortcutKeys(shortcut: string): string[] {
  return shortcut.split("+").filter(Boolean);
}

/** The shortcut in `aria-keyshortcuts` form, such as "Meta+D" or "Control+D". */
export function ariaShortcut(shortcut: string, mac: boolean): string {
  return shortcut
    .split("+")
    .filter(Boolean)
    .map((key) => {
      const known = ariaNames[key.toLowerCase()];
      return known ? known[mac ? 0 : 1] : key.length === 1 ? key.toUpperCase() : key;
    })
    .join("+");
}

/**
 * Whether shortcuts are announced with Apple's keys, matching what the key caps show. The server
 * and the first render assume another platform; the browser then switches to its own.
 */
export function useApplePlatform(): boolean {
  return useSyncExternalStore(
    () => () => {},
    isApplePlatform,
    () => false,
  );
}
