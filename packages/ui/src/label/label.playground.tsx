"use client";

import { Input } from "../input";
import { Label, type LabelProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { children: "Display name" };

/** One Label with exactly the props the docs preview sets. */
export function LabelPlayground(props: Partial<LabelProps>) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-1.5">
      <Label htmlFor="label-playground-name" {...props} />
      <Input id="label-playground-name" defaultValue="Maya Iyer" />
    </div>
  );
}
