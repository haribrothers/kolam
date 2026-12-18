import { PowderDrift } from ".";

export function PowderDriftDemo() {
  return (
    <PowderDrift className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Made by hand</h2>
        <p className="max-w-sm text-muted-foreground">A new pattern at your door every morning.</p>
      </div>
    </PowderDrift>
  );
}
