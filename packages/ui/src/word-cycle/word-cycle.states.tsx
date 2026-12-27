import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { WordCycle } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      <p className="font-semibold text-2xl text-foreground">{children}</p>
    </section>
  );
}

/** The Word cycle at rest on its first word, at its own width and at the widest word's. */
export function WordCycleStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <Panel label="own width">
          Work that feels <WordCycle words={["calm", "considered", "yours"]} /> every day
        </Panel>
        <Panel label="steady width">
          Work that feels <WordCycle words={["calm", "considered", "yours"]} stableWidth /> every
          day
        </Panel>
      </div>
    </MotionConfig>
  );
}
