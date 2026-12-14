"use client";

import { useState } from "react";
import { Button } from "../button";
import { NumberTicker } from ".";

export function NumberTickerDemo() {
  const [installs, setInstalls] = useState(1284);
  return (
    <div className="flex max-w-xs flex-col gap-3 rounded-card border border-border bg-surface p-5">
      <p className="text-muted-foreground text-sm">Installs this week</p>
      <p className="font-semibold text-4xl text-foreground">
        <NumberTicker value={installs} data-testid="installs" />
      </p>
      <Button variant="outline" size="sm" onClick={() => setInstalls((count) => count + 12)}>
        Add 12 installs
      </Button>
    </div>
  );
}
