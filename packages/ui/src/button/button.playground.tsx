"use client";

import { Button, type ButtonProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { children: "Default" };

/** One Button with exactly the props the docs preview sets. */
export function ButtonPlayground(props: Partial<ButtonProps>) {
  return <Button {...props} />;
}
