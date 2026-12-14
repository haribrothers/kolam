"use client";

import { useState } from "react";
import { RadioGroup, RadioGroupItem, type RadioGroupProps } from ".";

export function RadioGroupDemo(preview: Partial<RadioGroupProps>) {
  const [billing, setBilling] = useState("monthly");
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p id="billing-label" className="font-medium text-sm">
          Billing
        </p>
        <RadioGroup
          aria-labelledby="billing-label"
          value={billing}
          onValueChange={setBilling}
          {...preview}
        >
          <RadioGroupItem value="monthly" label="Monthly" />
          <RadioGroupItem value="yearly" label="Yearly" description="Two months free" />
        </RadioGroup>
      </div>
      <RadioGroup aria-label="Payment method" orientation="horizontal" defaultValue="card">
        <RadioGroupItem value="card" label="Card" />
        <RadioGroupItem value="bank" label="Bank transfer" disabled />
        <RadioGroupItem value="upi" label="UPI" />
      </RadioGroup>
      <RadioGroup aria-label="Plan" variant="cards" orientation="horizontal" defaultValue="pro">
        <RadioGroupItem value="pro" label="Pro" description="One developer" />
        <RadioGroupItem value="team" label="Team" description="Up to 10 people" />
      </RadioGroup>
    </div>
  );
}
