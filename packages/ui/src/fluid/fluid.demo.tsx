import { useRef, useState } from "react";
import { Button } from "../button";
import { Fluid, type FluidHandle } from ".";

export function FluidDemo() {
  const fluid = useRef<FluidHandle>(null);
  const [seed, setSeed] = useState(108);
  return (
    <Fluid
      ref={fluid}
      seed={seed}
      className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center"
    >
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">Colour on the water</h2>
        <p className="max-w-sm text-muted-foreground">Ten evenings of lamps and rangoli.</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => fluid.current?.splash()}>
            Stir
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSeed((last) => (last % 999) + 1)}>
            New design
          </Button>
        </div>
      </div>
    </Fluid>
  );
}
