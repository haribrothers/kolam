import { LightCorridor } from ".";

export function LightCorridorDemo() {
  return (
    <LightCorridor className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Walk in at nine</h2>
        <p className="max-w-sm text-muted-foreground">Two days of talks in the old mill.</p>
      </div>
    </LightCorridor>
  );
}
