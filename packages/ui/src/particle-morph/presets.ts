import type { ParticleMorphProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const particleMorphPresets = {
  "lotus-to-lamp": {},
  "powder-word": {
    source: "text",
    intro: "powder",
    mark: "square",
    size: 2,
    density: 3,
    stagger: 1,
    repelRadius: 72,
    drift: 0.3,
    highlightColor: "chart-4",
  },
  "ember-word": {
    source: "text",
    intro: "swirl",
    glow: true,
    density: 3,
    color: "accent",
    highlightColor: "chart-4",
    duration: 2,
    drift: 1,
    depth: 0.8,
    burst: 1.6,
  },
  "woven-strokes": {
    mark: "stroke",
    intro: "sweep",
    count: 2600,
    color: "chart-2",
    highlightColor: "accent",
    blend: "across",
    repel: 80,
    repelRadius: 140,
    depth: 0.2,
  },
} as const satisfies Record<NonNullable<ParticleMorphProps["preset"]>, Partial<ParticleMorphProps>>;
