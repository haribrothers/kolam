import { Fluid } from ".";
import { fluidPresets } from "./presets";

/** The fluid in every preset, and so in every look, behind a quiet heading. */
export function FluidStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(fluidPresets) as (keyof typeof fluidPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <Fluid
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Colour on the water at dusk
            </p>
          </Fluid>
        </section>
      ))}
    </div>
  );
}
