"use client";

import { useState } from "react";
import { Button } from "../button";
import { KolamCheck } from ".";

export function KolamCheckDemo() {
  const [round, setRound] = useState(0);
  return (
    <div className="flex w-72 flex-col items-center gap-3 rounded-card border border-border bg-surface p-6">
      <KolamCheck key={round} label="Theme published" data-testid="kolam-check" />
      <p className="font-medium text-foreground text-sm" aria-hidden="true">
        Theme published
      </p>
      <Button variant="outline" size="sm" onClick={() => setRound((count) => count + 1)}>
        Publish again
      </Button>
    </div>
  );
}
