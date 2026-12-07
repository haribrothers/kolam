import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

export const placeholderStyles = tv({
  slots: {
    root: "flex flex-col gap-(--space-2) rounded-(--radius-card) border border-(--border) bg-(--surface) p-(--space-4) text-(--foreground)",
    title: "text-sm font-semibold",
    separator: "h-px w-full bg-(--border)",
    body: "text-sm text-(--muted-foreground)",
  },
  variants: {
    tone: {
      neutral: {},
      dashed: { root: "border-dashed bg-(--background-sunken)" },
    },
  },
  defaultVariants: { tone: "neutral" },
});

export interface PlaceholderProps extends ComponentProps<"div"> {
  /** Short label for what will go here. Also names the note for assistive technology. */
  title: string;
  /** `dashed` draws a dashed edge, for a slot still to be filled. */
  tone?: "neutral" | "dashed";
}
