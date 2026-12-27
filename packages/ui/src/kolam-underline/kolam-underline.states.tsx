import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { KolamUnderline } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4 pb-6">
      <p className="caption text-muted-foreground">{label}</p>
      <p className="font-semibold text-3xl text-foreground">{children}</p>
    </section>
  );
}

/** The Kolam underline drawn: under a word, round it, short and long, and without its dots. */
export function KolamUnderlineStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <Panel label="underline">
          Make it <KolamUnderline>yours</KolamUnderline>
        </Panel>
        <Panel label="circle">
          Make it <KolamUnderline variant="circle">yours</KolamUnderline>
        </Panel>
        <Panel label="longer words">
          <KolamUnderline>calm and considered</KolamUnderline>
        </Panel>
        <Panel label="no dots, another colour">
          In a{" "}
          <KolamUnderline dots={false} color="chart-2">
            day
          </KolamUnderline>
        </Panel>
      </div>
    </MotionConfig>
  );
}
