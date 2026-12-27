import { AthangudiTiles } from ".";
import { athangudiTilesPresets } from "./presets";

/** Athangudi tiles at rest in every preset, behind a quiet heading. */
export function AthangudiTilesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(athangudiTilesPresets) as (keyof typeof athangudiTilesPresets)[]).map(
        (preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <AthangudiTiles
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                A house in Karaikudi
              </p>
            </AthangudiTiles>
          </section>
        ),
      )}
    </div>
  );
}
