import { KolamTiles } from ".";
import { kolamTilesPresets } from "./presets";

/** Kolam tiles at rest in every preset, behind a quiet heading. */
export function KolamTilesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(kolamTilesPresets) as (keyof typeof kolamTilesPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <KolamTiles
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Floors with a pattern of their own
            </p>
          </KolamTiles>
        </section>
      ))}
    </div>
  );
}
