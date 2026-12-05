import type { ReactNode } from "react";
import { ScrollArea } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const releases = ["v1.4.0", "v1.3.0", "v1.2.0", "v1.1.0", "v1.0.0", "v0.9.0", "v0.8.0"];

/** Every state on the Scroll area sheet: vertical, horizontal and keyboard focus. */
export function ScrollAreaStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="vertical">
        <ScrollArea className="h-32 rounded-control border border-border bg-surface">
          <ul>
            {releases.map((release) => (
              <li key={release} className="border-border border-b px-3 py-2 text-sm">
                {release}
              </li>
            ))}
          </ul>
        </ScrollArea>
      </Panel>
      <Panel label="horizontal">
        <ScrollArea
          orientation="horizontal"
          className="rounded-control border border-border bg-surface"
        >
          <div className="flex w-max gap-2 p-3">
            {["Inputs", "Overlays", "Navigation", "Data display", "Feedback", "Layout"].map(
              (tag) => (
                <span key={tag} className="rounded-badge bg-muted px-2 py-1 text-sm">
                  {tag}
                </span>
              ),
            )}
          </div>
        </ScrollArea>
      </Panel>
      <Panel label="focus">
        <ScrollArea
          data-state-focus=""
          className="h-24 rounded-control border border-border bg-surface"
        >
          <p className="p-3 text-sm">
            Scrolls with arrow keys and Page Up and Down when focused. Tab moves focus into the
            viewport only when there is something to scroll.
          </p>
        </ScrollArea>
      </Panel>
    </div>
  );
}
