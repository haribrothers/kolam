"use client";

import { useRef } from "react";
import { BeamLines } from ".";

const end =
  "grid size-14 place-items-center rounded-card border border-border bg-surface font-semibold text-foreground";

export function BeamLinesDemo() {
  const [hub, first, second] = [useRef(null), useRef(null), useRef(null)];
  return (
    <BeamLines
      pairs={[
        [first, hub],
        [second, hub],
      ]}
      className="flex h-56 max-w-3xl items-center justify-between rounded-card border border-border bg-background px-10"
    >
      <div className="flex flex-col gap-10">
        <span ref={first} className={end}>
          Sf
        </span>
        <span ref={second} className={end}>
          Mn
        </span>
      </div>
      <span ref={hub} className={end}>
        K
      </span>
    </BeamLines>
  );
}
