import type { ReactNode } from "react";
import { EmptyState } from "../empty-state";
import { Illustration, illustrationNames } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex justify-center">{children}</div>
    </section>
  );
}

/** Every state on the Illustration sheet: the six drawings, and one in an empty state at 120. */
export function IllustrationStates() {
  return (
    <div className="grid max-w-5xl grid-cols-4 gap-4">
      {illustrationNames.map((name) => (
        <Panel key={name} label={name}>
          <Illustration name={name} size={120} />
        </Panel>
      ))}
      <div className="col-span-2">
        <Panel label="in an empty state, 120">
          <EmptyState
            art={<Illustration name="empty-inbox" />}
            title="No messages yet"
            description="New messages show up here."
          />
        </Panel>
      </div>
    </div>
  );
}
