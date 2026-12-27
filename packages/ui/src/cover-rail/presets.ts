import type { CoverRailProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const coverRailPresets = {
  "record-shelf": {},
  "river-bend": {
    shape: "curved",
    bend: 3,
    wave: 0.7,
    cardWidth: 172,
    aspect: "portrait",
    radius: 20,
    edgeFade: 0.16,
  },
  "polished-floor": {
    cardWidth: 208,
    gap: 32,
    radius: 4,
    reflection: 0.5,
    edgeFade: 0.2,
  },
  hammock: {
    shape: "curved",
    bend: -5,
    wave: 0.35,
    cardWidth: 152,
    gap: 14,
    radius: 28,
    captions: "none",
    edgeFade: 0.08,
  },
  "slide-show": {
    cardWidth: 288,
    aspect: "landscape",
    gap: 20,
    radius: 10,
    autoplay: true,
    captions: "all",
    edgeFade: 0.2,
  },
} as const satisfies Record<NonNullable<CoverRailProps["preset"]>, Partial<CoverRailProps>>;
