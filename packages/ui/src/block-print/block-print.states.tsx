import { BlockPrint } from ".";
import { blockPrintPresets } from "./presets";

/** Block print at rest in every preset, behind a quiet heading. */
export function BlockPrintStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(blockPrintPresets) as (keyof typeof blockPrintPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <BlockPrint
            preset={preset}
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Printed by hand
            </p>
          </BlockPrint>
        </section>
      ))}
    </div>
  );
}
