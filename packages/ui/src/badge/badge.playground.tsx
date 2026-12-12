"use client";

import { Badge, type BadgeProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { children: "New" };

/** One Badge with exactly the props the docs preview sets. */
export function BadgePlayground(props: Partial<BadgeProps>) {
  return <Badge {...props} />;
}
