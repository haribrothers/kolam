"use client";

import { useRef } from "react";
import { BeamLines, type BeamLinesProps } from ".";
import { beamLinesPresets } from "./presets";

const end =
  "grid size-12 place-items-center rounded-card border border-border bg-surface text-foreground";

function Panel({ preset }: { preset: NonNullable<BeamLinesProps["preset"]> }) {
  const [hub, first, second] = [useRef(null), useRef(null), useRef(null)];
  return (
    <section className="flex flex-col gap-2">
      <p className="caption text-muted-foreground">preset: {preset}</p>
      <BeamLines
        preset={preset}
        pairs={[
          [first, hub],
          [second, hub],
        ]}
        className="flex h-48 items-center justify-between rounded-card border border-border bg-background px-8"
      >
        <div className="flex flex-col gap-8">
          <span ref={first} className={end}>
            Sf
          </span>
          <span ref={second} className={end}>
            Mn
          </span>
        </div>
        <p data-quiet="" className="font-semibold text-foreground">
          Connect everything
        </p>
        <span ref={hub} className={end}>
          K
        </span>
      </BeamLines>
    </section>
  );
}

/** Beam lines' still frame in every preset, with a quiet line of text on the way. */
export function BeamLinesStates() {
  return (
    <div className="grid max-w-4xl grid-cols-2 gap-6">
      {(Object.keys(beamLinesPresets) as (keyof typeof beamLinesPresets)[]).map((preset) => (
        <Panel key={preset} preset={preset} />
      ))}
    </div>
  );
}
