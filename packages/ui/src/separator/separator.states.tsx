import type { ReactNode } from "react";
import { Separator } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Separator sheet: horizontal, vertical and with a label. */
export function SeparatorStates() {
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-4">
      <Panel label="horizontal">
        <div className="flex flex-col gap-3 text-sm">
          <span>Account</span>
          <Separator />
          <span>Billing</span>
        </div>
      </Panel>
      <Panel label="vertical">
        <div className="flex h-5 items-center gap-3 text-sm">
          <span>Docs</span>
          <Separator orientation="vertical" />
          <span>Blog</span>
          <Separator orientation="vertical" />
          <span>Changelog</span>
        </div>
      </Panel>
      <Panel label="with label">
        <Separator label="or continue with" />
      </Panel>
    </div>
  );
}
