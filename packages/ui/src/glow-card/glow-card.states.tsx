import type { CSSProperties, ReactNode } from "react";
import { GlowCard } from ".";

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
    <>
      <p className="font-semibold text-foreground">Themes that follow you</p>
      <p className="text-muted-foreground text-sm">A new accent reaches the whole app at once.</p>
    </>
  );
}

/** The Glow card at rest, with the glow centred (focus inside) and under the pointer, and the pulli dots open. */
export function GlowCardStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="rest">
        <GlowCard className="flex flex-col gap-1 p-5">
          <Body />
        </GlowCard>
      </Panel>
      <Panel label="glow centred">
        <GlowCard className="flex flex-col gap-1 p-5 before:opacity-100">
          <Body />
        </GlowCard>
      </Panel>
      <Panel label="glow at the pointer">
        <GlowCard
          className="flex flex-col gap-1 p-5 before:opacity-100"
          style={{ "--k-x": "20%", "--k-y": "30%" } as CSSProperties}
        >
          <Body />
        </GlowCard>
      </Panel>
      {(["rangoli-powder", "mica-dust", "festival-tiles"] as const).map((preset) => (
        <Panel key={preset} label={`preset: ${preset}, open`}>
          <GlowCard
            preset={preset}
            trigger="always"
            className="flex h-40 flex-col justify-end gap-1 p-5"
          >
            <Body />
          </GlowCard>
        </Panel>
      ))}
    </div>
  );
}
