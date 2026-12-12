"use client";

import type { ComponentProps } from "react";
import { AspectRatio } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { ratio: 1.78 };

/** One AspectRatio with exactly the props the docs preview sets. */
export function AspectRatioPlayground(props: Partial<ComponentProps<typeof AspectRatio>>) {
  return (
    <div className="w-64">
      <AspectRatio
        ratio={1.78}
        className="rounded-control border border-border bg-muted"
        {...props}
      >
        <div className="flex items-end p-2">
          <span className="code-sm font-semibold text-foreground">16:9</span>
        </div>
      </AspectRatio>
    </div>
  );
}
