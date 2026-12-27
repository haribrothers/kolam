import type { ReactNode } from "react";
import { IconToggle } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </section>
  );
}

/** Each icon off and on, the three sizes, and with its label shown. */
export function IconToggleStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="off">
        <IconToggle icon="heart" label="Like" />
        <IconToggle icon="bell" label="Follow" />
        <IconToggle icon="star" label="Favourite" />
        <IconToggle icon="bookmark" label="Save" />
      </Panel>
      <Panel label="on">
        <IconToggle icon="heart" label="Like" defaultPressed />
        <IconToggle icon="bell" label="Follow" defaultPressed />
        <IconToggle icon="star" label="Favourite" defaultPressed />
        <IconToggle icon="bookmark" label="Save" defaultPressed />
      </Panel>
      <Panel label="16, 20 and 24 px">
        <IconToggle size="sm" defaultPressed />
        <IconToggle size="md" defaultPressed />
        <IconToggle size="lg" defaultPressed />
      </Panel>
      <Panel label="with its label, and disabled">
        <IconToggle preset="follow" defaultPressed />
        <IconToggle disabled />
      </Panel>
    </div>
  );
}
