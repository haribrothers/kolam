import type { CSSProperties, ReactNode } from "react";
import { SpotlightCard } from ".";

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

/** The Spotlight card at rest, with the glow centred (focus inside) and under the pointer. */
export function SpotlightCardStates() {
  return (
    <div className="grid max-w-4xl grid-cols-3 gap-4">
      <Panel label="rest">
        <SpotlightCard className="flex flex-col gap-1 p-5">
          <Body />
        </SpotlightCard>
      </Panel>
      <Panel label="glow centred">
        <SpotlightCard className="flex flex-col gap-1 p-5 before:opacity-100">
          <Body />
        </SpotlightCard>
      </Panel>
      <Panel label="glow at the pointer">
        <SpotlightCard
          className="flex flex-col gap-1 p-5 before:opacity-100"
          style={{ "--k-x": "20%", "--k-y": "30%" } as CSSProperties}
        >
          <Body />
        </SpotlightCard>
      </Panel>
    </div>
  );
}
