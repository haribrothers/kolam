import { FabricFlow } from ".";

export function FabricFlowDemo() {
  return (
    <FabricFlow className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Six yards, woven by hand</h2>
        <p className="max-w-sm text-muted-foreground">
          New silks from Kanchipuram, in store this week.
        </p>
      </div>
    </FabricFlow>
  );
}
