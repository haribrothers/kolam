import type { ReactNode } from "react";
import { SlideToConfirm } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface p-4">
      <p className="caption self-start text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Each preset at rest. */
export function SlideToConfirmStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="pay">
        <SlideToConfirm />
      </Panel>
      <Panel label="delete">
        <SlideToConfirm preset="delete" />
      </Panel>
      <Panel label="unlock">
        <SlideToConfirm preset="unlock" />
      </Panel>
      <Panel label="check in">
        <SlideToConfirm preset="check-in" />
      </Panel>
      <Panel label="send">
        <SlideToConfirm preset="send" />
      </Panel>
      <Panel label="fling">
        <SlideToConfirm preset="fling" />
      </Panel>
    </div>
  );
}
