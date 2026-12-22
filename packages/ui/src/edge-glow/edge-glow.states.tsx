import type { CSSProperties } from "react";
import { CardDescription, CardHeader, CardTitle } from "../card";
import { EdgeGlow } from ".";

const lit = { "--k-on": 1, "--k-x": "30%", "--k-y": "0px" } as CSSProperties;

function Body() {
  return (
    <CardHeader>
      <CardTitle>Rice flour, fine</CardTitle>
      <CardDescription>Two kilos, sieved twice.</CardDescription>
    </CardHeader>
  );
}

/** The card at rest, with its light on, and with the light on an outline. */
export function EdgeGlowStates() {
  return (
    <div className="grid max-w-3xl grid-cols-3 gap-6">
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">rest</p>
        <EdgeGlow>
          <Body />
        </EdgeGlow>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">lit</p>
        <EdgeGlow style={lit}>
          <Body />
        </EdgeGlow>
      </section>
      <section className="flex flex-col gap-2">
        <p className="caption text-muted-foreground">shape: svg, lit</p>
        <EdgeGlow shape="svg" thickness={2} style={lit} className="px-6 pt-14">
          <Body />
        </EdgeGlow>
      </section>
    </div>
  );
}
