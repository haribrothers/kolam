import { RainRipples } from ".";
import { rainRipplesPresets } from "./presets";

/** Rain ripples at rest in every preset, behind a quiet heading. */
export function RainRipplesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(rainRipplesPresets) as (keyof typeof rainRipplesPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <RainRipples
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Rain by four
            </p>
          </RainRipples>
        </section>
      ))}
    </div>
  );
}
