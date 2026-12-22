import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { TextDecode } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const headline = "font-semibold text-2xl text-foreground";

/** The Text decode's final frame in each look that changes it, and in Tamil. */
export function TextDecodeStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <Panel label="landed">
          <TextDecode as="h2" text="Theme published" className={headline} />
        </Panel>
        <Panel label="landed in a colour">
          <TextDecode as="h2" text="Theme published" settleTo="accent" className={headline} />
        </Panel>
        <Panel label="signal copies closed">
          <TextDecode as="h2" text="Signal found" preset="signal" className={headline} />
        </Panel>
        <Panel label="Tamil">
          <TextDecode as="h2" lang="ta" text="கோலம் தயார்" preset="tamil" className={headline} />
        </Panel>
      </div>
    </MotionConfig>
  );
}
