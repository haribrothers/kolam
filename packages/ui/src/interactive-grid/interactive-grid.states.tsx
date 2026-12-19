import { InteractiveGrid } from ".";
import { interactiveGridPresets } from "./presets";

/** Interactive grid at rest in every preset, behind a quiet heading. */
export function InteractiveGridStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(interactiveGridPresets) as (keyof typeof interactiveGridPresets)[]).map(
        (preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <InteractiveGrid
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                Every cell is an API
              </p>
            </InteractiveGrid>
          </section>
        ),
      )}
    </div>
  );
}
