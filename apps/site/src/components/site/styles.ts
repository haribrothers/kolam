import { focusRing, touchTarget } from "@internal/ui/system/control";

/** A text link in the site chrome: muted until hovered, foreground when it is the current page. */
export const chromeLink = [
  "inline-flex items-center rounded-badge text-muted-foreground transition-colors duration-(--duration-fast) ease-standard",
  "hover:text-foreground aria-[current=page]:font-medium aria-[current=page]:text-foreground",
  touchTarget,
  focusRing,
].join(" ");

/** A link inside running text. */
export const proseLink = [
  "rounded-xs text-foreground underline decoration-border underline-offset-4 transition-colors duration-(--duration-fast) ease-standard hover:decoration-foreground",
  focusRing,
].join(" ");
