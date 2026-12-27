import { PulliTrail } from ".";

/** At rest the trail draws nothing, so the section under it looks and works as it would alone. */
export function PulliTrailStates() {
  return (
    <section className="relative flex max-w-xl flex-col items-start gap-3 rounded-card border border-border bg-surface p-6">
      <p className="font-semibold text-foreground text-lg">Before the pointer comes</p>
      <p className="text-muted-foreground">The trail is empty and takes no clicks.</p>
      <a
        href="#trail"
        className="rounded-control text-accent-text underline outline-none focus-visible:shadow-focus-ring"
      >
        A link under it still works
      </a>
      <PulliTrail />
    </section>
  );
}
