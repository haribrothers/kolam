"use client";

import { useState } from "react";
import { SlideToConfirm } from ".";

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** A checkout card: slide to pay ₹1,240 for the order. Every third try the payment fails. */
export function SlideToConfirmDemo() {
  const [tries, setTries] = useState(0);
  const pay = async () => {
    setTries((count) => count + 1);
    await wait(1400);
    if ((tries + 1) % 3 === 0) throw new Error("declined");
  };
  return (
    <div className="flex w-96 max-w-full flex-col gap-5 rounded-card border border-border bg-surface p-5">
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex flex-col gap-1">
          <p className="m-0 font-medium text-foreground">Rangoli colour set</p>
          <p className="m-0 text-muted-foreground text-sm">12 powders, delivered Friday</p>
        </div>
        <p className="m-0 font-medium text-foreground tabular-nums">₹1,240</p>
      </div>
      <SlideToConfirm onConfirm={pay} data-testid="slide-to-confirm" />
    </div>
  );
}
