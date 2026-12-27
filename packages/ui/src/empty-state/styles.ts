import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

export const emptyStateStyles = tv({
  slots: {
    root: "mx-auto flex w-full max-w-90 flex-col items-center px-4 py-8 text-center",
    icon: "mb-3 flex size-10 items-center justify-center rounded-control bg-muted text-muted-foreground [&_svg]:size-icon-lg",
    art: "mb-4 flex max-w-full items-center justify-center [&>[data-slot=illustration]]:size-30",
    title: "font-semibold text-base text-foreground",
    description: "mt-1 text-muted-foreground text-sm",
    actions: "mt-4 flex flex-wrap items-center justify-center gap-2",
  },
});

export interface EmptyStateProps extends Omit<ComponentProps<"div">, "title" | "children"> {
  /** Replaces the variant's icon. */
  icon?: ReactNode;
  /** A larger picture in place of the icon, such as an illustration. */
  art?: ReactNode;
  /** Why the view is empty, in a few words. */
  title: string;
  /**
   * Makes the title a heading of this level, for an empty state that is the page or a section of
   * it. Without it the title is plain text.
   */
  headingLevel?: 1 | 2 | 3 | 4;
  /** What to do next, in one sentence. It can hold a link or a button. */
  description?: ReactNode;
  /** The main action. It is the first Tab stop inside the empty state. */
  action?: ReactNode;
  /** Picks the icon: an inbox, a magnifier, a warning sign or a person. Default first-use. */
  variant?: "first-use" | "no-results" | "error" | "no-access";
  /** Secondary actions, after the main one. */
  children?: ReactNode;
}
