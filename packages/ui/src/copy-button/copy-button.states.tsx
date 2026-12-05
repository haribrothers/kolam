import type { ReactNode } from "react";
import { CopyButton } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

function Code({ children }: { children: ReactNode }) {
  return (
    <div className="flex w-56 items-center justify-between gap-2 rounded-control border border-border bg-surface ps-3 pe-1 py-1">
      <code className="font-mono text-sm">npx kolam add card</code>
      {children}
    </div>
  );
}

/** Every state on the Copy button sheet: idle, hover, copied, focus, the sizes and the label. */
export function CopyButtonStates() {
  const value = "npx kolam add card";
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="idle">
        <Code>
          <CopyButton value={value} variant="inline" />
        </Code>
      </Panel>
      <Panel label="hover">
        <Code>
          <CopyButton value={value} variant="inline" data-state-hover="" />
        </Code>
      </Panel>
      <Panel label="copied">
        <Code>
          <CopyButton value={value} variant="inline" data-state-copied="" />
        </Code>
      </Panel>
      <Panel label="focus">
        <Code>
          <CopyButton value={value} variant="inline" data-state-focus="" />
        </Code>
      </Panel>
      <Panel label="icon · icon + label">
        <CopyButton value={value} />
        <CopyButton value={value} label="Copy" />
        <CopyButton value={value} label="Copy" data-state-copied="" />
      </Panel>
      <Panel label="sizes">
        <CopyButton value={value} size="sm" />
        <CopyButton value={value} size="md" />
      </Panel>
    </div>
  );
}
