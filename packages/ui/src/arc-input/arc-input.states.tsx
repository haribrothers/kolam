import type { ReactNode } from "react";
import { ArcInput } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Empty, filled, bowed the other way, nearly flat, and switched off. */
export function ArcInputStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="empty">
        <ArcInput placeholder="Type your name" />
      </Panel>
      <Panel label="filled">
        <ArcInput defaultValue="Meenakshi Sundaram" />
      </Panel>
      <Panel label="smile">
        <ArcInput preset="smile" defaultValue="Aru Natarajan" />
      </Panel>
      <Panel label="flat-ish">
        <ArcInput preset="flat-ish" placeholder="Type your name" />
      </Panel>
      <Panel label="disabled">
        <ArcInput defaultValue="Kavya" disabled />
      </Panel>
    </div>
  );
}
