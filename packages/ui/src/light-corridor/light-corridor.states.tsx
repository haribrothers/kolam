import { LightCorridor } from ".";
import { lightCorridorPresets } from "./presets";

/** Light corridor at rest in every preset, behind a quiet heading. */
export function LightCorridorStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(lightCorridorPresets) as (keyof typeof lightCorridorPresets)[]).map(
        (preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <LightCorridor
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                Walk in at nine
              </p>
            </LightCorridor>
          </section>
        ),
      )}
    </div>
  );
}
