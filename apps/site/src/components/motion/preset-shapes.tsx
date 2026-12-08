"use client";

import { Motion, type MotionPreset } from "@kolamui/motion";
import type { AnimationEvent, ReactNode } from "react";
import { Loop } from "@/components/docs/motion-tiles";

/** A rounded square in one theme colour. */
function Square({ tone = "bg-foreground" }: { tone?: string }) {
  return <span className={`block size-12 rounded-card ${tone}`} />;
}

function Arrow() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable={false}
      className="size-6 fill-none stroke-faint-foreground rtl:-scale-x-100"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 12h16m-5-5 5 5-5 5" />
    </svg>
  );
}

function Bars({ tone = "bg-foreground", count = 4 }: { tone?: string; count?: number }) {
  return Array.from({ length: count }, (_, index) => (
    <span key={index} className={`block h-2 w-28 rounded-xs ${tone}`} />
  ));
}

/** What each preset plays on. Presets not listed play on a plain square. */
const tones: Partial<Record<string, string>> = {
  "scale-in": "bg-accent",
  pop: "bg-chart-4",
  "flip-in": "bg-chart-2",
  "tilt-in": "bg-chart-3",
  "fade-out": "bg-muted-foreground",
  "scale-out": "bg-muted-foreground",
  "slide-out": "bg-muted-foreground",
  shake: "bg-danger",
  wiggle: "bg-chart-4",
  "pulse-ring": "bg-accent",
};

export interface PresetShapeProps {
  preset: string;
  /** Plays the preset now; otherwise the shape sits still at rest. */
  playing: boolean;
  /** Changing it plays the preset again from the start. */
  play?: number;
  onAnimationEnd?: (event: AnimationEvent) => void;
}

/**
 * A small picture of one preset: a square, a list, a card or the kolam loop. Still until
 * `playing`, then the preset plays on it through `Motion`.
 */
export function PresetShape({ preset, playing, play = 0, onAnimationEnd }: PresetShapeProps) {
  const wrap = (children: ReactNode, className = "block") =>
    playing ? (
      <Motion
        key={play}
        as="span"
        preset={preset as MotionPreset}
        data-playing=""
        className={className}
        onAnimationEnd={onAnimationEnd}
      >
        {children}
      </Motion>
    ) : (
      <span className={className}>{children}</span>
    );

  switch (preset) {
    case "slide-in":
      return (
        <span className="flex items-center gap-3">
          <Arrow />
          {wrap(<Square />)}
        </span>
      );
    case "slide-out":
      return (
        <span className="flex items-center gap-3">
          {wrap(<Square tone={tones[preset]} />)}
          <Arrow />
        </span>
      );
    case "stagger-list":
      return wrap(<Bars />, "flex flex-col gap-1.5");
    case "collapse":
      return wrap(
        <span className="flex w-32 flex-col gap-1.5 rounded-control border border-border bg-surface p-2.5">
          <Bars tone="bg-muted" count={2} />
        </span>,
      );
    case "flip":
      // At rest only the front shows; playing, the back face turns into view.
      if (!playing) return <span className="block size-12 rounded-card bg-foreground" />;
      return wrap(
        <>
          <span className="block size-12 rounded-card bg-foreground" />
          <span className="block size-12 rounded-card bg-chart-2" />
        </>,
        "grid",
      );
    case "highlight":
      return (
        <span className="flex w-36 flex-col gap-1.5">
          <span className="block h-3 rounded-xs bg-muted" />
          {wrap(<span className="block h-3" />, "block rounded-xs border border-border")}
          <span className="block h-3 rounded-xs bg-muted" />
        </span>
      );
    case "shimmer":
      return wrap(<Bars tone="bg-skeleton" count={2} />, "flex flex-col gap-1.5 rounded-xs");
    case "trace":
      return wrap(<Loop />);
    case "pulse-ring":
      return wrap(<Square tone={tones[preset]} />, "block rounded-card");
    default:
      return wrap(<Square tone={tones[preset]} />);
  }
}
