import { DiyaLights } from ".";
import { diyaLightsPresets } from "./presets";

/** Diya lights at rest in every preset, behind a quiet heading. */
export function DiyaLightsStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(diyaLightsPresets) as (keyof typeof diyaLightsPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <DiyaLights
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Happy Karthigai
            </p>
          </DiyaLights>
        </section>
      ))}
    </div>
  );
}
