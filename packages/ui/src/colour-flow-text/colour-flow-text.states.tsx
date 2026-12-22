import { MotionConfig } from "@kolamui/motion";
import type { ReactNode } from "react";
import { ColourFlowText } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const headline = "font-bold text-3xl";

/** The Colour flow text held still: the gradient, the soft pools and two colours of its own. */
export function ColourFlowTextStates() {
  return (
    <MotionConfig reducedMotion="always">
      <div className="grid max-w-4xl grid-cols-2 gap-4">
        <Panel label="gradient">
          <ColourFlowText as="h2" className={headline}>
            Ship faster
          </ColourFlowText>
        </Panel>
        <Panel label="mesh">
          <ColourFlowText as="h2" fill="mesh" className={headline}>
            Ship faster
          </ColourFlowText>
        </Panel>
        <Panel label="other colours">
          <ColourFlowText
            as="h2"
            color1="accent"
            color2="chart-3"
            color3="chart-3"
            className={headline}
          >
            Ship faster
          </ColourFlowText>
        </Panel>
      </div>
    </MotionConfig>
  );
}
