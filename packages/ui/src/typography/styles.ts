import type { ComponentProps } from "react";
import { tv } from "tailwind-variants";

/**
 * Styles the plain elements inside it: h1 36, h2 28, h3 22, h4 18, body 15 on a 1.6 line height,
 * small 13, quotes on a thin rule, lists and inline code. The `lead` and `small` classes from the
 * tokens still apply to a paragraph; `muted` quietens any element. Selectors sit in :where() so
 * a class on an element always wins.
 */
export const typographyStyles = tv({
  base: [
    "font-sans text-[0.9375rem] text-foreground leading-[1.6]",
    "[&_:where(h1)]:font-semibold [&_:where(h1)]:text-[2.25rem] [&_:where(h1)]:leading-[1.1] [&_:where(h1)]:tracking-[-0.025em]",
    "[&_:where(h2)]:font-semibold [&_:where(h2)]:text-[1.75rem] [&_:where(h2)]:leading-[1.2] [&_:where(h2)]:tracking-[-0.02em]",
    "[&_:where(h3)]:font-semibold [&_:where(h3)]:text-[1.375rem] [&_:where(h3)]:leading-[1.3] [&_:where(h3)]:tracking-[-0.015em]",
    "[&_:where(h4)]:font-semibold [&_:where(h4)]:text-[1.125rem] [&_:where(h4)]:leading-[1.4]",
    "[&_:where(.lead)]:text-muted-foreground [&_:where(.muted)]:text-muted-foreground",
    "[&_:where(small)]:text-[0.8125rem] [&_:where(small)]:leading-[1.45]",
    "[&_:where(a)]:text-accent-text [&_:where(a)]:underline [&_:where(a)]:underline-offset-4 [&_:where(a:hover)]:no-underline",
    "[&_:where(a)]:rounded-badge [&_:where(a)]:outline-none [&_:where(a:focus-visible)]:shadow-focus-ring",
    "[&_:where(blockquote)]:border-border [&_:where(blockquote)]:border-s-[length:var(--typography-blockquote-border-width,2px)] [&_:where(blockquote)]:ps-3 [&_:where(blockquote)]:text-muted-foreground",
    "[&_:where(ul)]:list-disc [&_:where(ol)]:list-decimal [&_:where(ul,ol)]:ps-5 [&_:where(li+li)]:mt-1",
    "[&_:where(:not(pre)>code)]:rounded-badge [&_:where(:not(pre)>code)]:bg-muted [&_:where(:not(pre)>code)]:px-1 [&_:where(:not(pre)>code)]:py-0.5 [&_:where(:not(pre)>code)]:font-mono [&_:where(:not(pre)>code)]:text-[0.8125rem]",
  ],
  variants: {
    variant: {
      default: "[&>:where(*+*)]:mt-3",
      // Long text: more room around headings, and lines that stay under 72 characters.
      prose: [
        "max-w-[46ch]",
        "[&>:where(*+*)]:mt-4 [&>:where(*+h1,*+h2)]:mt-10 [&>:where(*+h3,*+h4)]:mt-8 [&>:where(h1,h2,h3,h4)+*]:mt-3",
      ],
    },
  },
  defaultVariants: { variant: "default" },
});

export interface TypographyProps extends ComponentProps<"div"> {
  /** `prose` is for long text: more space around headings and lines under 72 characters. */
  variant?: "default" | "prose";
}
