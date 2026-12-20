import { ReliefTiles } from ".";
import { reliefTilesPresets } from "./presets";

/** Relief tiles at rest in every preset, behind a quiet heading. */
export function ReliefTilesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(reliefTilesPresets) as (keyof typeof reliefTilesPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <ReliefTiles
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Laid by hand
            </p>
          </ReliefTiles>
        </section>
      ))}
    </div>
  );
}
