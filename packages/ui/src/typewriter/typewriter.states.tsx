import type { ReactNode } from "react";
import { Typewriter } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Typewriter's still frame: the full text with a steady caret, as a headline and a command. */
export function TypewriterStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <Panel label="headline">
        <Typewriter
          as="h2"
          text="Theme it forever."
          className="font-semibold text-2xl text-foreground"
        />
      </Panel>
      <Panel label="command">
        <Typewriter
          as="p"
          text="npx kolamui add typewriter"
          className="font-mono text-foreground text-sm"
        />
      </Panel>
    </div>
  );
}
