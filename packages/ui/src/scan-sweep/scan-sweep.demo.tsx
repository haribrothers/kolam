import { ScanSweep } from ".";

export function ScanSweepDemo() {
  return (
    <ScanSweep className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Every server, watched</h2>
        <p className="max-w-sm text-muted-foreground">Know in seconds when one goes quiet.</p>
      </div>
    </ScanSweep>
  );
}
