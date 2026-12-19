import { useRef } from "react";
import { Button } from "../button";
import { WaterRangoli, type WaterRangoliHandle } from ".";

export function WaterRangoliDemo() {
  const water = useRef<WaterRangoliHandle>(null);
  return (
    <WaterRangoli
      ref={water}
      className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center"
    >
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Colour on the water</h2>
        <p className="max-w-sm text-muted-foreground">Ten evenings of lamps and rangoli.</p>
        <Button variant="outline" size="sm" onClick={() => water.current?.splash()}>
          Stir
        </Button>
      </div>
    </WaterRangoli>
  );
}
