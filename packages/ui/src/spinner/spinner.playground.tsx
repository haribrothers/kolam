"use client";

import { Spinner, type SpinnerProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { label: "Loading members…" };

/** One Spinner with exactly the props the docs preview sets. */
export function SpinnerPlayground(props: Partial<SpinnerProps>) {
  return <Spinner delay={0} label="Loading members…" {...props} />;
}
