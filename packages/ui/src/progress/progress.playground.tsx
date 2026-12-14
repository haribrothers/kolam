"use client";

import { Progress, type ProgressProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { value: 64, label: "Uploading" };

/** One Progress with exactly the props the docs preview sets. */
export function ProgressPlayground(props: Partial<ProgressProps>) {
  return (
    <div className="flex w-full max-w-sm flex-col">
      <Progress value={64} label="Uploading" {...props} />
    </div>
  );
}
