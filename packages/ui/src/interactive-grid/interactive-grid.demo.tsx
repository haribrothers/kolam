import { InteractiveGrid } from ".";

export function InteractiveGridDemo() {
  return (
    <InteractiveGrid className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Every cell is an API</h2>
        <p className="max-w-sm text-muted-foreground">Read it, write it, watch it change.</p>
      </div>
    </InteractiveGrid>
  );
}
