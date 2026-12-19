import { EmberField } from ".";

export function EmberFieldDemo() {
  return (
    <EmberField className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Cooked slowly, over wood</h2>
        <p className="max-w-sm text-muted-foreground">
          Dinner from seven. Ask for a table by the fire.
        </p>
      </div>
    </EmberField>
  );
}
