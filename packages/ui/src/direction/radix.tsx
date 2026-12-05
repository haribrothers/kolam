"use client";

import { Direction as RadixDirection } from "radix-ui";
import { type DirectionProps, directionClass } from "./styles";

/** Sets left-to-right or right-to-left for everything inside it. */
export function Direction({ dir, className, children, ...props }: DirectionProps) {
  return (
    <RadixDirection.Provider dir={dir}>
      <div {...props} dir={dir} data-slot="direction" className={className ?? directionClass}>
        {children}
      </div>
    </RadixDirection.Provider>
  );
}
