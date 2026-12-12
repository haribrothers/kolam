"use client";

import { Checkbox, type CheckboxProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { label: "Select all" };

/** One Checkbox with exactly the props the docs preview sets. */
export function CheckboxPlayground(props: Partial<CheckboxProps>) {
  return <Checkbox label="Select all" {...props} />;
}
