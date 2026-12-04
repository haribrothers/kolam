import type { ReactNode } from "react";
import { RadioGroup, RadioGroupItem } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Radio group sheet: default, focus, a disabled option, hover and cards. */
export function RadioGroupStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="default">
        <RadioGroup aria-label="Billing" defaultValue="monthly">
          <RadioGroupItem value="monthly" label="Monthly" />
          <RadioGroupItem value="yearly" label="Yearly" />
        </RadioGroup>
      </Panel>
      <Panel label="focus">
        <RadioGroup aria-label="Billing" defaultValue="yearly">
          <RadioGroupItem value="monthly" label="Monthly" />
          <RadioGroupItem value="yearly" label="Yearly" data-state-focus="" />
        </RadioGroup>
      </Panel>
      <Panel label="disabled option">
        <RadioGroup aria-label="Payment" defaultValue="card">
          <RadioGroupItem value="card" label="Card" />
          <RadioGroupItem value="bank" label="Bank transfer" disabled />
        </RadioGroup>
      </Panel>
      <Panel label="hover">
        <RadioGroup aria-label="Payment" defaultValue="card">
          <RadioGroupItem value="card" label="Card" />
          <RadioGroupItem value="upi" label="UPI" data-state-hover="" />
        </RadioGroup>
      </Panel>
      <Panel label="cards">
        <RadioGroup aria-label="Plan" variant="cards" orientation="horizontal" defaultValue="pro">
          <RadioGroupItem value="pro" label="Pro" description="One developer" />
          <RadioGroupItem value="team" label="Team" description="Up to 10 people" />
        </RadioGroup>
      </Panel>
      <Panel label="horizontal">
        <RadioGroup aria-label="Size" orientation="horizontal" defaultValue="m">
          <RadioGroupItem value="s" label="Small" />
          <RadioGroupItem value="m" label="Medium" />
          <RadioGroupItem value="l" label="Large" />
        </RadioGroup>
      </Panel>
    </div>
  );
}
