"use client";

import { RadioGroup, RadioGroupItem, type RadioGroupProps } from ".";

/** One RadioGroup with exactly the props the docs preview sets. */
export function RadioGroupPlayground(props: Partial<RadioGroupProps>) {
  return (
    <RadioGroup aria-label="Billing" defaultValue="monthly" {...props}>
      <RadioGroupItem value="monthly" label="Monthly" />
      <RadioGroupItem value="yearly" label="Yearly" description="Two months free" />
    </RadioGroup>
  );
}
