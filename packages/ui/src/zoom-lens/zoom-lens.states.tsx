import type { ReactNode } from "react";
import { ZoomLens } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex w-72 flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

const words =
  "Every pot is thrown by hand, dried in the shade for a week and fired with coconut husk. Look closely and you can see the turner's fingers in the clay.";

/** The lens before it is asked for, and the glass at rest: a bead, a ring and a tinted bead. */
export function ZoomLensStates() {
  return (
    <div className="flex max-w-3xl flex-wrap gap-8">
      <Panel label="zoom, before the pointer comes">
        <ZoomLens label="Magnifier, zoom" className="rounded-card bg-surface p-5">
          <p>{words}</p>
        </ZoomLens>
      </Panel>
      <Panel label="glass bead">
        <ZoomLens
          label="Magnifier, bead"
          style="glass"
          size={120}
          className="rounded-card bg-surface p-5"
        >
          <p>{words}</p>
        </ZoomLens>
      </Panel>
      <Panel label="glass ring">
        <ZoomLens
          label="Magnifier, ring"
          style="glass"
          glass="ring"
          size={130}
          className="rounded-card bg-surface p-5"
        >
          <p>{words}</p>
        </ZoomLens>
      </Panel>
      <Panel label="tinted glass">
        <ZoomLens
          label="Magnifier, tinted"
          style="glass"
          size={120}
          tint={0.4}
          color="chart-2"
          className="rounded-card bg-surface p-5"
        >
          <p>{words}</p>
        </ZoomLens>
      </Panel>
    </div>
  );
}
