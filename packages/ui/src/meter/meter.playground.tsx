"use client";

import type { ComponentProps } from "react";
import { Meter } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { value: 7, max: 10, high: 8, label: "Seats" };

/** One Meter with exactly the props the docs preview sets. */
export function MeterPlayground(props: Partial<ComponentProps<typeof Meter>>) {
  return (
    <div className="flex w-full max-w-sm flex-col">
      <Meter value={7} max={10} high={8} label="Seats" {...props} />
    </div>
  );
}
