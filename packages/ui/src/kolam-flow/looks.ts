// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  layers: ["fibres"],
  fibresEach: ["fibres"],
  fibre: ["fibres"],
  dotDensity: ["fibres"],
  softness: ["lines"],
  height: ["lines"],
  gap: ["lines"],
  folds: ["lines"],
  split: ["lines"],
  fray: ["lines"],
  taper: ["lines", "pinched"],
  crossings: ["pinched"],
  waveCount: ["pinched", "fibres"],
  pinch: ["pinched"],
  spread: ["pinched", "fibres", "twists"],
  position: ["pinched"],
  depth: ["pinched", "twists"],
  mirror: ["pinched"],
  twist: ["fibres", "twists"],
  cutEnds: ["fibres"],
  volume: ["fibres"],
  recede: ["fibres"],
  turbulence: ["flux"],
  fluidity: ["flux"],
  edgeWidth: ["flux"],
  sharpness: ["flux"],
  color4: ["pinched", "fibres"],
  color5: ["pinched", "fibres"],
  blendColors: ["fibres"],
  coreColor: ["pinched"],
  foldColor: ["fibres"],
  glowReach: ["pinched"],
  foldLight: ["fibres"],
  depthBlur: ["fibres"],
  focus: ["fibres"],
  dust: ["fibres"],
  sparkle: ["fibres"],
  shimmer: ["flux"],
  sway: ["pinched"],
  roll: ["fibres"],
  drift: ["fibres"],
  pulses: ["pinched"],
  flowTo: ["flux"],
  pointerEffect: ["lines", "fibres"],
  pointerLag: ["flux"],
  count: ["lines", "pinched", "twists"],
};

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.style
    .unwrap()
    .options.map((style) => [
      style,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(style) ?? true),
    ]),
);
