import type { SphereGalleryProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const sphereGalleryPresets = {
  "courtyard-dome": {},
  "night-gallery": {
    columns: 24,
    tileRadius: 6,
    gap: 0.08,
    fit: 1.05,
    pitchLimit: 16,
    inertia: 1,
    mono: true,
    edgeFade: 0.45,
    fadeColor: "media-ground",
    intro: "spin",
  },
  "round-tiles": {
    columns: 40,
    tileRadius: 50,
    gap: 0.26,
    fit: 1.1,
    pitchLimit: 24,
    edgeFade: 0.2,
  },
  "lamp-menu": { mode: "menu", tileRadius: 18, gap: 0.16, fit: 0.9 },
} as const satisfies Record<NonNullable<SphereGalleryProps["preset"]>, Partial<SphereGalleryProps>>;
