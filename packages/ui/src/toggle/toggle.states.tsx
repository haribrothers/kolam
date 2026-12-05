import type { ReactNode } from "react";
import { BoldIcon, ItalicIcon, StarIcon, UnderlineIcon } from "../../demo/icons";
import { Toggle } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

/** Every state on the Toggle sheet: off, on, hover, focus, outline on, disabled, and the sizes. */
export function ToggleStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-4">
      <Panel label="off">
        <Toggle aria-label="Bold">
          <BoldIcon />
        </Toggle>
      </Panel>
      <Panel label="on">
        <Toggle aria-label="Bold" defaultPressed>
          <BoldIcon />
        </Toggle>
      </Panel>
      <Panel label="hover">
        <Toggle aria-label="Italic" data-state-hover="">
          <ItalicIcon />
        </Toggle>
      </Panel>
      <Panel label="focus">
        <Toggle aria-label="Underline" data-state-focus="">
          <UnderlineIcon />
        </Toggle>
      </Panel>
      <Panel label="outline · on">
        <Toggle variant="outline" defaultPressed>
          <StarIcon />
          Starred
        </Toggle>
      </Panel>
      <Panel label="disabled">
        <Toggle aria-label="Bold" disabled>
          <BoldIcon />
        </Toggle>
      </Panel>
      <Panel label="sizes">
        <Toggle size="sm" aria-label="Bold, small">
          <BoldIcon />
        </Toggle>
        <Toggle size="md" aria-label="Bold, medium">
          <BoldIcon />
        </Toggle>
        <Toggle size="lg" aria-label="Bold, large">
          <BoldIcon />
        </Toggle>
      </Panel>
    </div>
  );
}
