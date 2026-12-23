import type { ModelStageProps } from "./styles";

/**
 * Ready-made settings by name, for the `preset` prop and the playground's Preset select. The first
 * is the defaults; each other one lists only what it changes.
 */
export const modelStagePresets = {
  "shop-window": {},
  "dawn-shelf": {
    light: "dawn",
    backdrop: "room",
    rotateSpeed: 0.25,
    float: 0,
    shadow: 0.6,
    fit: 0.7,
    startTilt: 6,
    intro: "fade",
  },
  "lamp-light": {
    light: "lamp",
    backdrop: "room",
    brightness: 1.2,
    rotateSpeed: 0.3,
    lean: 0.35,
    float: 0,
    shadow: 0.8,
    startTilt: 8,
    intro: "fade",
  },
  turntable: {
    light: "dusk",
    zoom: true,
    drag: "turntable",
    rotateSpeed: 1.1,
    rotateDelay: 1,
    lean: 0,
    float: 0,
    fit: 0.85,
    startTilt: 24,
    intro: "spin",
  },
} as const satisfies Record<NonNullable<ModelStageProps["preset"]>, Partial<ModelStageProps>>;
