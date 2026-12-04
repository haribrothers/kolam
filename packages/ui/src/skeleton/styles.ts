import type { ComponentProps, ReactNode } from "react";
import { tv } from "tailwind-variants";

/** The sheen that sweeps across a skeleton. Added to the document once. */
export const shimmerKeyframes =
  "@keyframes kolam-shimmer{from{transform:translateX(-100%)}to{transform:translateX(100%)}}";

export const skeletonStyles = tv({
  slots: {
    root: [
      "relative block max-w-full overflow-hidden bg-skeleton",
      // One sweep per --duration-loop; with reduced motion the sheen is gone and the shape stays.
      "after:absolute after:inset-0 after:bg-linear-to-r after:from-transparent after:via-surface/60 after:to-transparent after:content-['']",
      "after:animate-[kolam-shimmer_var(--duration-loop)_linear_infinite] motion-reduce:after:hidden motion-reduce:after:animate-none",
    ],
    lines: "flex w-full flex-col gap-2",
  },
  variants: {
    shape: {
      text: { root: "h-3 w-full rounded-xs" },
      circle: { root: "size-10 shrink-0 rounded-full" },
      rect: { root: "h-24 w-full rounded-control" },
    },
  },
  defaultVariants: { shape: "text" },
});

export interface SkeletonProps extends Omit<ComponentProps<"span">, "children"> {
  /** The width of the content it replaces: a number is px, a string any CSS length. */
  width?: number | string;
  /** The height of the content it replaces: a number is px, a string any CSS length. */
  height?: number | string;
  /** text: a line; circle: an avatar; rect: an image or a card. */
  shape?: "text" | "circle" | "rect";
  /** Several text lines, the last one shorter, like a paragraph. */
  lines?: number;
  children?: ReactNode;
}

export interface SkeletonRegionProps extends ComponentProps<"div"> {
  /** While true the region is aria-busy and announces `label`; set it false once content arrives. */
  loading?: boolean;
  /** What is loading, for screen readers. Default "Loading". */
  label?: string;
}

/** A number is px; anything else is used as written. */
export const cssLength = (value: number | string | undefined) =>
  typeof value === "number" ? `${value}px` : value;
