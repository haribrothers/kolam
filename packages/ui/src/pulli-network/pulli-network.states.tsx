import { PulliNetwork } from ".";
import { pulliNetworkPresets } from "./presets";

/** Pulli network at rest in every preset, behind a quiet heading. */
export function PulliNetworkStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(pulliNetworkPresets) as (keyof typeof pulliNetworkPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <PulliNetwork
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Meet your street
            </p>
          </PulliNetwork>
        </section>
      ))}
    </div>
  );
}
