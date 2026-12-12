"use client";

import type { ComponentProps } from "react";
import { Illustration } from ".";

/** One Illustration with exactly the props the docs preview sets. */
export function IllustrationPlayground(props: Partial<ComponentProps<typeof Illustration>>) {
  return <Illustration name="success" {...props} />;
}
