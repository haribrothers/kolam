"use client";

import { useState } from "react";
import { Dial } from ".";

/** A sound panel: volume with its trail, and bass on a dial of its own. */
export function DialDemo() {
  const [volume, setVolume] = useState(40);
  return (
    <div className="flex items-end gap-8 rounded-card border border-border bg-surface p-6">
      <Dial value={volume} onValueChange={setVolume} trail unit="%" data-testid="dial" />
      <Dial label="Bass" size="sm" min={-12} max={12} defaultValue={3} unit=" dB" />
    </div>
  );
}
