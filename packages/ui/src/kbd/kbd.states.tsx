import type { ReactNode } from "react";
import { Kbd } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Kbd sheet: one key, a combination and a key inside a sentence. */
export function KbdStates() {
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-4">
      <Panel label="single">
        <Kbd keys={["Esc"]} />
      </Panel>
      <Panel label="combination">
        <Kbd keys={["mod", "shift", "P"]} />
      </Panel>
      <Panel label="in a sentence">
        <p className="text-sm">
          Press <Kbd keys={["mod", "K"]} /> to search
        </p>
      </Panel>
    </div>
  );
}
