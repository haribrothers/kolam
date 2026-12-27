import { DawnGlow } from ".";
import { dawnGlowPresets } from "./presets";

/** Dawn glow's still frame in every preset, behind a quiet heading. */
export function DawnGlowStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(dawnGlowPresets) as (keyof typeof dawnGlowPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <DawnGlow
            preset={preset}
            className="flex h-48 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              Up with the sun
            </p>
          </DawnGlow>
        </section>
      ))}
    </div>
  );
}
