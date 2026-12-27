import { RippleLines } from ".";
import { rippleLinesPresets } from "./presets";

/** Ripple lines at rest in every preset, behind a quiet heading. */
export function RippleLinesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(rippleLinesPresets) as (keyof typeof rippleLinesPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <RippleLines
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Learn the veena
            </p>
          </RippleLines>
        </section>
      ))}
    </div>
  );
}
