import { Grain } from ".";
import { grainPresets } from "./presets";

/** Grain's still frame in every preset, behind a quiet heading. */
export function GrainStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(grainPresets) as (keyof typeof grainPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <Grain
            preset={preset}
            className="flex h-48 items-center justify-center rounded-card border border-border bg-linear-to-br from-surface to-muted"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Shot on film
            </p>
          </Grain>
        </section>
      ))}
    </div>
  );
}
