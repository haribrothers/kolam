import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { FocusText } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Focus text's final frame: every word sharp, as a headline and in a sentence. */
export function FocusTextStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <Panel label="headline">
          <FocusText
            as="h2"
            text="Design with full attention"
            className="font-semibold text-2xl text-foreground"
          />
        </Panel>
        <Panel label="in a sentence">
          <p className="text-foreground">
            We work <FocusText text="one thing at a time" className="font-medium" /> here.
          </p>
        </Panel>
      </div>
    </MotionConfig>
  );
}
