"use client";

import { Stepper, type StepperProps } from ".";

const setup = [{ label: "Account" }, { label: "Team" }, { label: "Theme" }];

/** The default example's own values, which the playground starts from. */
export const defaults = { current: 1 };

/** One Stepper with exactly the props the docs preview sets. */
export function StepperPlayground(props: Partial<StepperProps>) {
  return <Stepper aria-label="Workspace setup" steps={setup} current={1} {...props} />;
}
