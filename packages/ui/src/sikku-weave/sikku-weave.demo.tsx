import { SikkuWeave } from ".";

export function SikkuWeaveDemo() {
  return (
    <SikkuWeave className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">
          Drawn by hand, one line at a time
        </h2>
        <p className="max-w-sm text-muted-foreground">
          Classes in kolam and rangoli, every weekend in the old town.
        </p>
      </div>
    </SikkuWeave>
  );
}
