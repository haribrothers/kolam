import { PetalBurst } from ".";

/** Petal burst at rest: a burst leaves nothing behind, so its box shows only its content. */
export function PetalBurstStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-4">
      <section className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4">
        <p className="caption text-muted-foreground">at rest</p>
        <PetalBurst className="flex h-32 items-center justify-center">
          <span className="text-foreground text-sm">Invites sent</span>
        </PetalBurst>
      </section>
    </div>
  );
}
