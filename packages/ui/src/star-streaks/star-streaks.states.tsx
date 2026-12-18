import { StarStreaks } from ".";
import { starStreaksPresets } from "./presets";

/** Star streaks' still frame in every preset, behind a quiet heading. */
export function StarStreaksStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(starStreaksPresets) as (keyof typeof starStreaksPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <StarStreaks
            preset={preset}
            className="flex h-48 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Make a wish
            </p>
          </StarStreaks>
        </section>
      ))}
    </div>
  );
}
