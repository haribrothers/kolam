"use client";

import type { ComponentProps } from "react";
import { Placeholder } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = {
  title: "Chart goes here",
  children: "Revenue by month will appear once data arrives.",
};

/** One Placeholder with exactly the props the docs preview sets. */
export function PlaceholderPlayground(props: Partial<ComponentProps<typeof Placeholder>>) {
  return <Placeholder title="Chart goes here" {...props} />;
}
