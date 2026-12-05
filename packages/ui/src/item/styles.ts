import type { ComponentProps, ReactElement, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const itemStyles = tv({
  slots: {
    group: "flex flex-col gap-2",
    root: [
      "group/item relative isolate flex w-full items-center gap-3 rounded-control border text-sm",
      "transition-colors duration-(--duration-fast) ease-standard",
      "data-selected:border-transparent data-selected:bg-nav-active",
    ],
    // The link or button that makes the whole row one Tab stop. Its ::after covers the row, so
    // the row is clickable everywhere and shows the hover and focus around the whole row.
    main: [
      "flex min-w-0 flex-1 items-center gap-3 text-start text-inherit no-underline",
      "cursor-pointer after:absolute after:inset-0 after:-z-10 after:rounded-control",
      "after:transition-colors after:duration-(--duration-fast) after:ease-standard",
      "hover:after:bg-hover group-data-selected/item:hover:after:bg-transparent",
      "outline-none focus-visible:after:shadow-focus-ring",
    ],
    content: "flex min-w-0 flex-1 items-center gap-3",
    media:
      "flex shrink-0 items-center justify-center text-muted-foreground [&_svg]:size-icon-md [&_svg]:shrink-0",
    text: "flex min-w-0 flex-1 flex-col",
    title: "truncate font-medium text-foreground leading-5",
    description: "truncate text-muted-foreground text-xs leading-4",
    actions: "relative flex shrink-0 items-center gap-2",
    check: "size-icon-sm shrink-0 text-foreground",
  },
  variants: {
    variant: {
      default: { root: "border-border bg-surface" },
      outline: { root: "border-input bg-transparent" },
      muted: { root: "border-transparent bg-muted" },
    },
    size: {
      sm: { root: "min-h-12 px-3 py-1" },
      md: { root: "min-h-15 px-4 py-2.5" },
    },
  },
  defaultVariants: { variant: "default", size: "md" },
});

export interface ItemProps extends Omit<ComponentProps<"div">, "children"> {
  /** default: a bordered row on the surface; outline: a stronger border; muted: a filled row. */
  variant?: "default" | "outline" | "muted";
  /** sm rows are 48 px tall, md rows 60 px. */
  size?: "sm" | "md";
  /** Marks the row as the chosen one: the active background, a check and "selected" for screen readers. */
  selected?: boolean;
  /**
   * Base UI: makes the row a link or button, such as `render={<a href="/invoices/1042" />}`. The
   * whole row is then one Tab stop; ItemActions stay separate Tab stops beside it.
   */
  render?: ReactElement;
  /** Radix variant only: the single child element (a link or button) becomes the row's main area. */
  asChild?: boolean;
  children?: ReactNode;
}
