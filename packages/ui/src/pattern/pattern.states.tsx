import { Pattern } from ".";
import { patternPresets } from "./presets";

/** Pattern's still frame in every preset, behind a quiet heading. */
export function PatternStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(patternPresets) as (keyof typeof patternPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <Pattern
            preset={preset}
            className="flex h-48 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Quietly set
            </p>
          </Pattern>
        </section>
      ))}
    </div>
  );
}
