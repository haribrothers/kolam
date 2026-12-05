import type { ComponentProps } from "react";

export interface AspectRatioProps extends ComponentProps<"div"> {
  /** Width divided by height, such as `16 / 9`. Defaults to a square. */
  ratio?: number;
}

/**
 * Keeps one child (an image, video or embed) at a fixed shape as its width changes, with the CSS
 * aspect-ratio property. The child fills the box.
 */
export function AspectRatio({ ratio = 1, className, style, children, ...props }: AspectRatioProps) {
  return (
    <div
      {...props}
      data-slot="aspect-ratio"
      style={{ ...style, aspectRatio: String(ratio) }}
      className={[
        "relative w-full overflow-hidden *:size-full [&>img]:object-cover [&>video]:object-cover",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
