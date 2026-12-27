import { IsometricCubes } from ".";
import { isometricCubesPresets } from "./presets";

/** Isometric cubes at rest in every preset, behind a quiet heading. */
export function IsometricCubesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(isometricCubesPresets) as (keyof typeof isometricCubesPresets)[]).map(
        (preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <IsometricCubes
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                Every crate, accounted for
              </p>
            </IsometricCubes>
          </section>
        ),
      )}
    </div>
  );
}
