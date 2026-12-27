import { PerspectiveGrid } from ".";
import { perspectiveGridPresets } from "./presets";

/** Perspective grid at rest in every preset, behind a quiet heading. */
export function PerspectiveGridStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(perspectiveGridPresets) as (keyof typeof perspectiveGridPresets)[]).map(
        (preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <PerspectiveGrid
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                Two days in Chennai
              </p>
            </PerspectiveGrid>
          </section>
        ),
      )}
    </div>
  );
}
