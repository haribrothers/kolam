import type { ReactNode } from "react";
import { PulliField } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** The Pulli field's still frame behind a quiet heading, a smaller grid, the other dot shapes and each lens. */
export function PulliFieldStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      <Panel label="behind a heading">
        <PulliField className="flex h-48 items-center justify-center rounded-card border border-border bg-background">
          <p data-quiet="" className="font-semibold text-2xl text-foreground">
            Ship faster
          </p>
        </PulliField>
      </Panel>
      <Panel label="7 × 5 dots">
        <PulliField
          columns={7}
          rows={5}
          className="h-48 rounded-card border border-border bg-surface"
        />
      </Panel>
      {(["line", "slat", "square", "pixel", "glyph", "shapes"] as const).map((shape) => (
        <Panel key={shape} label={`shape: ${shape}`}>
          <PulliField
            shape={shape}
            columns={11}
            rows={5}
            dotSize={8}
            className="h-32 rounded-card border border-border bg-background"
          />
        </Panel>
      ))}
      {(["crystal-bead", "honeycomb-glass", "stepwell", "temple-whirl"] as const).map((preset) => (
        <Panel key={preset} label={`preset: ${preset}`}>
          <PulliField
            preset={preset}
            className="flex h-56 items-center rounded-card border border-border bg-background px-8"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Ship faster
            </p>
          </PulliField>
        </Panel>
      ))}
    </div>
  );
}
