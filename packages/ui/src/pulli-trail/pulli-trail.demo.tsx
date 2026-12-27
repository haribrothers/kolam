import { PulliTrail } from ".";

export function PulliTrailDemo() {
  return (
    <section className="relative grid min-h-64 max-w-xl place-items-center rounded-card border border-border">
      <p className="text-muted-foreground">Move the pointer over this section</p>
      <PulliTrail />
    </section>
  );
}
