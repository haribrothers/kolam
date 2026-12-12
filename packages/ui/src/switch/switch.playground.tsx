"use client";

import { Switch, type SwitchProps } from ".";

/** The default example's own values, which the playground starts from. */
export const defaults = { label: "Airplane mode" };

/** One Switch with exactly the props the docs preview sets. */
export function SwitchPlayground(props: Partial<SwitchProps>) {
  return <Switch label="Airplane mode" {...props} />;
}
