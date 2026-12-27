import { useRef } from "react";
import { Button } from "../button";
import { MonsoonBolt, type MonsoonBoltHandle } from ".";

export function MonsoonBoltDemo() {
  const bolt = useRef<MonsoonBoltHandle>(null);
  return (
    <MonsoonBolt
      ref={bolt}
      className="flex h-72 max-w-3xl items-center justify-center rounded-card border border-border bg-background p-8 text-center"
    >
      <div data-quiet="" className="flex flex-col items-center gap-2">
        <h2 className="font-semibold text-3xl text-foreground">The rains are here</h2>
        <p className="max-w-sm text-muted-foreground">Know an hour before it pours.</p>
        <Button variant="outline" size="sm" onClick={() => bolt.current?.strike()}>
          Strike
        </Button>
      </div>
    </MonsoonBolt>
  );
}
