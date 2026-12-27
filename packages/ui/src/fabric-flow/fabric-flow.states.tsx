import { FabricFlow } from ".";
import { fabricFlowPresets } from "./presets";

/** Fabric flow at rest in every preset, behind a quiet heading. */
export function FabricFlowStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(fabricFlowPresets) as (keyof typeof fabricFlowPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <FabricFlow
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Six yards, woven by hand
            </p>
          </FabricFlow>
        </section>
      ))}
    </div>
  );
}
