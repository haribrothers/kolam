import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";
import { focusRing } from "../../system/control";

export const breadcrumbStyles = tv({
  slots: {
    root: "min-w-0",
    list: "flex min-w-0 flex-wrap items-center gap-1.5 text-[0.84375rem] text-muted-foreground",
    item: "inline-flex min-w-0 items-center gap-1.5",
    link: [
      "truncate rounded-badge text-muted-foreground no-underline transition-colors duration-(--duration-fast) ease-standard hover:text-foreground",
      "pointer-coarse:min-w-touch-min pointer-coarse:py-3 pointer-coarse:text-center",
      focusRing,
    ],
    current: "truncate font-medium text-foreground",
    // The chevron points towards the next crumb; the chevron icon turns round itself right to left.
    separator: "flex size-3.5 shrink-0 items-center justify-center [&_svg]:size-full",
    ellipsis: [
      "inline-flex size-6 cursor-pointer items-center justify-center rounded-badge text-muted-foreground transition-colors duration-(--duration-fast) ease-standard hover:bg-hover hover:text-foreground data-popup-open:bg-hover data-[state=open]:bg-hover [&_svg]:size-4",
      "pointer-coarse:size-touch-min",
      focusRing,
    ],
  },
});

export interface BreadcrumbItem {
  label: string;
  /** Where the level links to. The last item is the current page and never links. */
  href?: string;
}

export interface BreadcrumbProps extends Omit<ComponentProps<"nav">, "children"> {
  /** The path from the top level down to the current page, which comes last. */
  items: BreadcrumbItem[];
  /**
   * The most levels to show. Longer paths keep the first level and the last ones, and put the
   * levels between them in a menu behind an ellipsis.
   */
  maxItems?: number;
  /** Names the navigation landmark. Defaults to "Breadcrumb". */
  "aria-label"?: string;
  /** Where the menu of hidden levels renders. Defaults to the end of the document body. */
  container?: HTMLElement | null;
}
