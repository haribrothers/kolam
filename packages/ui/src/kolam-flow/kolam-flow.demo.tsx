import { KolamFlow } from ".";

export function KolamFlowDemo() {
  return (
    <KolamFlow className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Two weeks of the Margazhi season</h2>
        <p className="max-w-sm text-muted-foreground">
          Every sabha, every evening, in one calendar.
        </p>
      </div>
    </KolamFlow>
  );
}
