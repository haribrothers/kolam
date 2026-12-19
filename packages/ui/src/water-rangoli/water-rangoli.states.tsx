import { WaterRangoli } from ".";
import { waterRangoliPresets } from "./presets";

/** Water rangoli at rest in every preset, behind a quiet heading. */
export function WaterRangoliStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(waterRangoliPresets) as (keyof typeof waterRangoliPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <WaterRangoli
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Colour on the water at dusk
            </p>
          </WaterRangoli>
        </section>
      ))}
    </div>
  );
}
