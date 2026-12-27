import { Button } from "../button";
import { ReliefTiles } from ".";

export function ReliefTilesDemo() {
  return (
    <ReliefTiles className="flex h-80 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center">
      <div data-quiet="" className="flex flex-col items-center gap-3">
        <h2 className="font-semibold text-3xl text-foreground">Laid by hand</h2>
        <p className="max-w-sm text-muted-foreground">Floors that catch the evening light.</p>
        <Button size="sm" variant="outline">
          See the tiles
        </Button>
      </div>
    </ReliefTiles>
  );
}
