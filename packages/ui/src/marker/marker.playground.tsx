"use client";

import { Marker, type MarkerProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { label: "Searching the docs…" };

/** One Marker with exactly the props the docs preview sets. */
export function MarkerPlayground(props: Partial<MarkerProps>) {
  return (
    <div className="flex w-full max-w-md flex-col">
      <Marker variant="status" state="running" label="Searching the docs…" {...props} />
    </div>
  );
}
