import { GlowOrb } from ".";
import { glowOrbPresets } from "./presets";

/** Glow orb at rest in every preset, behind a quiet heading. */
export function GlowOrbStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(glowOrbPresets) as (keyof typeof glowOrbPresets)[]).map((preset) => (
        <section key={preset} className="flex flex-col gap-2">
          <p className="caption text-muted-foreground">preset: {preset}</p>
          <GlowOrb
            preset={preset}
            state="listening"
            className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
          >
            <p data-quiet="" className="font-semibold text-2xl text-foreground">
              How can I help?
            </p>
          </GlowOrb>
        </section>
      ))}
    </div>
  );
}
