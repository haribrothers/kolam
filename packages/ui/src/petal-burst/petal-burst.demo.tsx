"use client";

import { useRef, useState } from "react";
import { Button } from "../button";
import { PetalBurst, type PetalBurstHandle } from ".";

export function PetalBurstDemo() {
  const petals = useRef<PetalBurstHandle>(null);
  const [sent, setSent] = useState(0);
  return (
    <PetalBurst
      ref={petals}
      className="flex w-80 flex-col items-center gap-3 rounded-card border border-border bg-surface p-8"
    >
      <p className="font-medium text-foreground text-sm">Invite your team</p>
      <Button
        onClick={(event) => {
          petals.current?.burst(event);
          setSent((count) => count + 1);
        }}
      >
        Send invites
      </Button>
      <p className="m-0 min-h-5 text-muted-foreground text-sm" aria-live="polite">
        {sent > 0 ? "Invites sent" : ""}
      </p>
    </PetalBurst>
  );
}
