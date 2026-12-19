import { SikkuWeave } from ".";
import { sikkuWeavePresets } from "./presets";

/** Sikku weave at rest in every preset, behind a quiet heading. */
export function SikkuWeaveStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(sikkuWeavePresets) as (keyof typeof sikkuWeavePresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <SikkuWeave
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Drawn by hand, one line at a time
            </p>
          </SikkuWeave>
        </section>
      ))}
    </div>
  );
}
