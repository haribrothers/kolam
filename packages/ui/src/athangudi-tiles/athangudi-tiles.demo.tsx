import { AthangudiTiles } from ".";

export function AthangudiTilesDemo() {
  return (
    <AthangudiTiles className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">A house in Karaikudi</h2>
        <p className="max-w-sm text-muted-foreground">Six rooms, one long verandah.</p>
      </div>
    </AthangudiTiles>
  );
}
