"use client";

import { Avatar, type AvatarProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { name: "Asha Kumar", size: "lg" };

/** One Avatar with exactly the props the docs preview sets. */
export function AvatarPlayground(props: Partial<AvatarProps>) {
  return <Avatar size="lg" name="Asha Kumar" {...props} />;
}
