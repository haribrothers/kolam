import type { ReactNode } from "react";
import { Switch } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Switch sheet: off, on, focus, disabled, small and with a description. */
export function SwitchStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="off">
        <Switch label="Airplane mode" />
      </Panel>
      <Panel label="on">
        <Switch label="Airplane mode" defaultChecked />
      </Panel>
      <Panel label="focus">
        <Switch label="Airplane mode" defaultChecked data-state-focus="" />
      </Panel>
      <Panel label="disabled">
        <Switch label="Managed by admin" disabled />
      </Panel>
      <Panel label="small">
        <Switch label="Compact" size="sm" defaultChecked />
      </Panel>
      <Panel label="with description">
        <Switch label="Product analytics" description="Off by default" />
      </Panel>
    </div>
  );
}
