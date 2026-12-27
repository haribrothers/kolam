import type { ReactNode } from "react";
import { SplitReveal } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const headline = "font-semibold text-2xl text-foreground";

/** The Split reveal's final frame, split each way and in scripts that must stay whole. */
export function SplitRevealStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="by word">
        <SplitReveal as="h2" text="Ship your design system" className={headline} />
      </Panel>
      <Panel label="by letter, kerned">
        <SplitReveal as="h2" text="AVATAR Type, To Wear" by="letter" className={headline} />
      </Panel>
      <Panel label="by line">
        <SplitReveal
          as="p"
          text="Lines arrive one after another, however the text wraps in its column."
          by="line"
          effect="fold"
          className="text-foreground"
        />
      </Panel>
      <Panel label="Tamil letters">
        <SplitReveal
          as="h2"
          lang="ta"
          text="கோலம் போடுவோம்"
          by="letter"
          effect="echo"
          className={headline}
        />
      </Panel>
    </div>
  );
}
