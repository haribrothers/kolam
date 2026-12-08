"use client";

import { Motion, type MotionPreset, motionPresets } from "@kolamui/motion";
import { type ReactNode, useState } from "react";
import { motionPresetGroups } from "@/lib/motion-docs";
import "@kolamui/motion/styles.css";

/**
 * Every built-in preset by group. Rendered here, on the client side of the page, because the
 * motion package is a client module.
 */
export function PresetList() {
  return (
    <dl
      aria-label="Built-in presets"
      className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_minmax(0,1fr)]"
    >
      {motionPresetGroups(motionPresets).map((group) => (
        <div key={group.title} className="contents">
          <dt className="font-medium text-foreground">{group.title}</dt>
          <dd className="text-muted-foreground">
            {group.presets.map((preset, index) => (
              <span key={preset.name}>
                {index > 0 ? ", " : null}
                <code className="font-mono text-foreground text-xs">{preset.name}</code>
                {preset.depth ? " (3D)" : null}
              </span>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The kolam loop, drawn by trace. */
export function Loop() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable={false} className="size-14">
      <path
        d="M16 3 Q29 3 29 16 Q29 29 16 29 Q3 29 3 16 Q3 3 16 3 M16 3 Q16 16 29 16 Q16 16 16 29 Q16 16 3 16 Q16 16 16 3"
        className="fill-none stroke-accent"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const tiles: { preset: MotionPreset; shape: ReactNode }[] = [
  { preset: "fade-up", shape: <span className="block size-14 rounded-card bg-foreground" /> },
  { preset: "scale-in", shape: <span className="block size-14 rounded-card bg-accent" /> },
  { preset: "trace", shape: <Loop /> },
];

/**
 * One tile: its shape sits still until the tile is hovered, focused or clicked, then plays the
 * preset once (its reduced form when motion is reduced). Each play mounts the shape again.
 */
function Tile({ preset, shape }: { preset: MotionPreset; shape: ReactNode }) {
  const [plays, setPlays] = useState(0);
  const play = () => setPlays((count) => count + 1);
  return (
    <button
      type="button"
      data-preset={preset}
      aria-label={`Play ${preset}`}
      onPointerEnter={play}
      onFocus={play}
      onClick={play}
      className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-3 rounded-card border border-border bg-surface p-4 outline-none transition-colors duration-(--duration-fast) ease-standard hover:bg-hover focus-visible:shadow-focus-ring"
    >
      <span className="flex size-14 items-center justify-center">
        {plays === 0 ? (
          shape
        ) : (
          <Motion key={plays} as="span" preset={preset} data-playing="">
            {shape}
          </Motion>
        )}
      </span>
      <span className="font-mono text-foreground text-xs">{preset}</span>
    </button>
  );
}

/** The "Use a preset" tiles. Nothing plays on load. */
export function PresetTiles() {
  return (
    <div className="grid grid-cols-3 gap-3">
      {tiles.map((tile) => (
        <Tile key={tile.preset} {...tile} />
      ))}
    </div>
  );
}
