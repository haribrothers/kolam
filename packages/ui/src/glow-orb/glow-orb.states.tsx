import { GlowOrb } from ".";
import { glowOrbPresets } from "./presets";

const styles = ["soft", "halo", "glass", "filaments", "rings"] as const;
const states = ["idle", "listening", "thinking", "speaking"] as const;

/** Glow orb in every preset behind a quiet heading, and each style in its four states, small. */
export function GlowOrbStates() {
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div className="grid grid-cols-2 gap-6">
        {(Object.keys(glowOrbPresets) as (keyof typeof glowOrbPresets)[]).map((preset) => (
          <section key={preset} className="flex flex-col gap-2">
            <p className="caption text-muted-foreground">preset: {preset}</p>
            <GlowOrb
              preset={preset}
              className="flex h-56 items-center justify-center rounded-card border border-border bg-background"
            >
              <p data-quiet="" className="font-semibold text-2xl text-foreground">
                How can I help?
              </p>
            </GlowOrb>
          </section>
        ))}
      </div>
      {styles.map((style) => (
        <section key={style} className="flex items-center gap-4">
          <p className="caption w-20 text-muted-foreground">{style}</p>
          {states.map((state) => (
            <GlowOrb key={state} style={style} state={state} level={0.8} className="size-16" />
          ))}
        </section>
      ))}
    </div>
  );
}
