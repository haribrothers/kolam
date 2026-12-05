"use client";

import { type ReactNode, useState } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from ".";
import { AshaCard } from "./hover-card.demo";

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-card border border-border p-4">
      <p className="caption text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

/** Every state on the Hover card sheet: open under its link. */
export function HoverCardStates() {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  return (
    <div className="grid max-w-5xl grid-cols-2 gap-4">
      <Panel label="open">
        <div className="relative h-44 pt-2 text-sm">
          {container ? (
            <p>
              Assigned to{" "}
              <HoverCard open container={container}>
                <HoverCardTrigger href="#asha">@asha</HoverCardTrigger>
                <HoverCardContent>
                  <AshaCard />
                </HoverCardContent>
              </HoverCard>
            </p>
          ) : null}
          <div ref={setContainer} />
        </div>
      </Panel>
    </div>
  );
}
