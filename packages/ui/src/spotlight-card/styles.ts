import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const spotlightCardStyles = tv({
  slots: {
    root: [
      "group/spotlight relative isolate overflow-hidden rounded-card border border-border bg-surface",
      // The glow, centred until the pointer moves it.
      "before:pointer-events-none before:absolute before:inset-0 before:-z-10 before:content-['']",
      "before:bg-radial-[circle_at_var(--k-x,50%)_var(--k-y,50%)] before:from-accent/20 before:to-transparent before:to-60%",
      "before:opacity-0 before:transition-opacity before:duration-(--duration-base) before:ease-standard",
      // It shows under the pointer and while focus is inside, so the keyboard sees it too.
      "hover:before:opacity-100 focus-within:before:opacity-100",
    ],
  },
});

export type SpotlightCardProps = ComponentProps<"div">;
