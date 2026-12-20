import { MonsoonBolt } from ".";
import { monsoonBoltPresets } from "./presets";

/** Monsoon bolt at rest in every preset, behind a quiet heading. */
export function MonsoonBoltStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(monsoonBoltPresets) as (keyof typeof monsoonBoltPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <MonsoonBolt
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              The rains are here
            </p>
          </MonsoonBolt>
        </section>
      ))}
    </div>
  );
}
