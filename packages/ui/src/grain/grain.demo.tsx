import { Grain } from ".";

export function GrainDemo() {
  return (
    <Grain className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-linear-to-br from-surface to-muted p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Shot on film</h2>
        <p className="max-w-sm text-muted-foreground">A little grain over a smooth colour.</p>
      </div>
    </Grain>
  );
}
