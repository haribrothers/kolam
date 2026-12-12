"use client";

import type { ComponentProps } from "react";
import { Icon } from ".";

/** One Icon with exactly the props the docs preview sets. */
export function IconPlayground(props: Partial<ComponentProps<typeof Icon>>) {
  return <Icon name="calendar" size="lg" {...props} />;
}
