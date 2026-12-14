import { createContext, type ReactNode } from "react";
import { tv } from "tailwind-variants";
import { focusRing, overlayRadius, overlaySurface } from "../../system/control";

export const navigationMenuStyles = tv({
  slots: {
    root: "relative flex min-w-0 items-center",
    // Under 640 px the row of links gives way to a button that opens the same links in a sheet.
    list: "flex items-center gap-1 max-sm:hidden",
    item: "relative",
    trigger: [
      "inline-flex h-8 cursor-pointer select-none items-center gap-1 whitespace-nowrap rounded-control px-2.5 font-medium text-muted-foreground text-sm no-underline",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground",
      "data-popup-open:bg-hover data-popup-open:text-foreground data-[state=open]:bg-hover data-[state=open]:text-foreground",
      "aria-[current=page]:text-foreground data-active:text-foreground data-current:text-foreground",
      "pointer-coarse:min-h-touch-min",
      focusRing,
    ],
    positioner: "z-(--z-dropdown) outline-none",
    popup: [
      "z-(--z-dropdown) w-max max-w-[min(40rem,calc(100vw-var(--spacing)*4))] p-1.5 text-foreground text-sm outline-none",
      overlayRadius,
      overlaySurface,
    ],
    // Radix renders a panel inside its item, so it sits just below the trigger.
    inlinePanel: "absolute top-full start-0 mt-1",
    panel: "grid gap-1 sm:grid-cols-2",
    link: [
      "flex min-w-56 items-start gap-2.5 rounded-badge px-2.5 py-2 text-foreground no-underline outline-none",
      "transition-colors duration-(--duration-fast) ease-standard hover:bg-hover focus-visible:bg-hover data-highlighted:bg-hover",
      "aria-[current=page]:bg-hover",
      focusRing,
    ],
    chevron:
      "size-3 shrink-0 transition-transform duration-(--duration-fast) ease-standard in-data-popup-open:rotate-180 in-data-[state=open]:rotate-180",
    linkIcon:
      "mt-0.5 flex size-icon-sm shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-full",
    linkBody: "flex min-w-0 flex-col",
    linkTitle: "font-medium text-sm",
    linkDescription: "text-muted-foreground text-xs",
    menuButton: [
      "inline-flex size-control cursor-pointer items-center justify-center rounded-control text-foreground transition-colors duration-(--duration-fast) ease-standard hover:bg-hover sm:hidden [&_svg]:size-icon-md",
      "pointer-coarse:size-touch-min",
      focusRing,
    ],
    // The phone sheet leaves a strip of the page in view.
    sheet: "max-w-[min(--spacing(90),85vw)]!",
    sheetList: "flex flex-col gap-4",
    sheetGroup: "flex flex-col gap-1",
    sheetHeading: "px-2.5 font-medium text-muted-foreground text-xs",
    sheetLink: [
      "flex min-h-touch-min items-center rounded-badge px-2.5 font-medium text-foreground text-sm no-underline transition-colors duration-(--duration-fast) ease-standard hover:bg-hover aria-[current=page]:bg-hover",
      focusRing,
    ],
  },
});

export interface NavigationMenuItem {
  /** The text of the top-level link or trigger. */
  label: string;
  /** Makes the item a plain link. */
  href?: string;
  /** A panel the item opens, such as `NavigationMenuLink` elements. */
  content?: ReactNode;
  /**
   * Marks the item as holding the current page: a link gets `aria-current="page"`, a trigger is
   * drawn as current while one of its panel's links is the page.
   */
  active?: boolean;
  /** Classes for the item in the row, such as one that hides it at some widths. */
  className?: string;
}

export interface NavigationMenuProps {
  /** Top-level links, and the panels of the ones that open. */
  items: NavigationMenuItem[];
  /** The label of the item whose panel is open at first. */
  defaultValue?: string;
  /** Names the navigation landmark. Defaults to "Main". */
  "aria-label"?: string;
  /** The title of the sheet the links move into on phones. Defaults to "Navigation". */
  sheetTitle?: string;
  /** Where panels render. Defaults to the end of the document body. */
  container?: HTMLElement | null;
  /** Shows a chevron after each trigger, turning while its panel is open. */
  chevrons?: boolean;
  className?: string;
}

export interface NavigationMenuLinkProps {
  href: string;
  /** The link's name. */
  title: ReactNode;
  /** A second, quieter line under the title. */
  description?: ReactNode;
  icon?: ReactNode;
  /** Marks the link as the current page. */
  active?: boolean;
  className?: string;
}

/** Whether links render in the desktop panel or in the phone sheet, which has no primitive. */
export const NavigationMenuPlace = createContext<"bar" | "sheet">("bar");
