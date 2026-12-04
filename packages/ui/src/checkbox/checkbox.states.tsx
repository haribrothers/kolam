import type { ReactNode } from "react";
import { Checkbox } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-col items-start gap-3">{children}</div>
    </section>
  );
}

/**
 * Every state on the Checkbox sheet: unchecked, checked, indeterminate, hover, focus, disabled,
 * invalid, with a description, and the card variant.
 */
export function CheckboxStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="unchecked">
        <Checkbox label="Email me updates" />
      </Panel>
      <Panel label="checked">
        <Checkbox label="Email me updates" defaultChecked />
      </Panel>
      <Panel label="indeterminate">
        <Checkbox label="Select all" checked="indeterminate" />
      </Panel>
      <Panel label="hover">
        <Checkbox label="Email me updates" data-state-hover="" />
      </Panel>
      <Panel label="focus">
        <Checkbox label="Email me updates" defaultChecked data-state-focus="" />
      </Panel>
      <Panel label="disabled">
        <Checkbox label="Required by admin" disabled defaultChecked />
      </Panel>
      <Panel label="invalid">
        <div>
          <Checkbox label="I accept the licence" error="Accept to continue" />
        </div>
      </Panel>
      <Panel label="with description">
        <Checkbox label="Weekly digest" description="One email on Mondays" defaultChecked />
      </Panel>
      <Panel label="card">
        <Checkbox variant="card" label="Pro" description="One developer" defaultChecked />
        <Checkbox variant="card" label="Team" description="Up to 10 people" />
      </Panel>
    </div>
  );
}
