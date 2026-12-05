import type { ReactNode } from "react";
import { Resizable, ResizableHandle, ResizablePanel } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

function Split({
  handle,
  direction = "horizontal",
  collapsed = false,
}: {
  handle?: Record<`data-${string}`, string>;
  direction?: "horizontal" | "vertical";
  collapsed?: boolean;
}) {
  return (
    <div className="h-28 overflow-hidden rounded-card border border-border bg-surface">
      <Resizable direction={direction}>
        <ResizablePanel defaultSize={collapsed ? 0 : 40} collapsible>
          <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
            Sidebar
          </div>
        </ResizablePanel>
        <ResizableHandle {...handle} />
        <ResizablePanel>
          <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
            Content
          </div>
        </ResizablePanel>
      </Resizable>
    </div>
  );
}

/** Every state on the Resizable sheet: default, hover and dragging, focus, vertical, collapsed. */
export function ResizableStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="default">
        <Split />
      </Panel>
      <Panel label="hover · dragging">
        <Split handle={{ "data-state-hover": "" }} />
      </Panel>
      <Panel label="focus">
        <Split handle={{ "data-state-focus": "" }} />
      </Panel>
      <Panel label="vertical">
        <Split direction="vertical" />
      </Panel>
      <Panel label="with collapse">
        <Split collapsed />
      </Panel>
    </div>
  );
}
