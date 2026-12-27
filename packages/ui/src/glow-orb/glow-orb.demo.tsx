import { GlowOrb } from ".";

/** The orb in a hero, and as small as it goes beside an assistant's words. */
export function GlowOrbDemo() {
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <GlowOrb
        state="listening"
        className="flex h-80 items-end justify-center rounded-card border border-border bg-background p-6"
      >
        <p data-quiet="" className="font-medium text-foreground text-lg">
          Listening…
        </p>
      </GlowOrb>
      <div className="flex items-center gap-3">
        <GlowOrb state="thinking" className="size-16" />
        <p className="text-muted-foreground">Looking through your orders…</p>
      </div>
    </div>
  );
}
