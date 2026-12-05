"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { type DirectionProps, directionClass } from "./styles";

/** Sets left-to-right or right-to-left for everything inside it. */
export function Direction({ dir, className, children, ...props }: DirectionProps) {
  return (
    <DirectionProvider direction={dir}>
      <div {...props} dir={dir} data-slot="direction" className={className ?? directionClass}>
        {children}
      </div>
    </DirectionProvider>
  );
}
