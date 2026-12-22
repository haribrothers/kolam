import type { CSSProperties, ReactNode } from "react";
import { CardDescription, CardHeader, CardTitle } from "../card";
import { TiltCard, TiltLayer } from ".";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

function Body() {
  return (
    <CardHeader>
      <CardTitle>Evening raga</CardTitle>
      <CardDescription>Lotus Hall, Saturday at 6:30 pm.</CardDescription>
    </CardHeader>
  );
}

const lit = { "--tilt-on": 1, "--tilt-lx": "25%", "--tilt-ly": "20%" } as CSSProperties;

/** The tilt card at rest, with its light on, with a layer, and with a back. */
export function TiltCardStates() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-6">
      <Panel label="rest">
        <TiltCard>
          <Body />
        </TiltCard>
      </Panel>
      <Panel label="light at the pointer">
        <TiltCard style={lit}>
          <Body />
        </TiltCard>
      </Panel>
      <Panel label="a layer above the card">
        <TiltCard style={{ ...lit, "--tilt-x": -1, "--tilt-y": -1 } as CSSProperties}>
          <Body />
          <TiltLayer depth={80} className="self-start font-semibold">
            ₹650
          </TiltLayer>
        </TiltCard>
      </Panel>
      <Panel label="with a back">
        <TiltCard back={<p>Doors open at 6 pm.</p>}>
          <Body />
        </TiltCard>
      </Panel>
    </div>
  );
}
