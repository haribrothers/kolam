"use client";

import { Kbd, type KbdProps } from ".";

/** One Kbd, the search shortcut, with exactly the props the docs preview sets. */
export function KbdPlayground(props: Partial<KbdProps>) {
  return <Kbd keys={["mod", "K"]} {...props} />;
}
