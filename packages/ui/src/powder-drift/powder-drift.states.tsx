import type { ReactNode } from "react";
import { PowderDrift } from ".";
import { powderDriftPresets } from "./presets";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Powder drift's still frame in every preset, behind a quiet heading. */
export function PowderDriftStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(powderDriftPresets) as (keyof typeof powderDriftPresets)[]).map((preset) => (
        <Panel key={preset} label={`preset: ${preset}`}>
          <PowderDrift
            preset={preset}
            className="flex h-48 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Made by hand
            </p>
          </PowderDrift>
        </Panel>
      ))}
    </div>
  );
}
