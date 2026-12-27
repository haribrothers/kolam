// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  foldCount: ["sheen"],
  depth: ["sheen"],
  ripple: ["sheen"],
  height: ["satin"],
  duneSize: ["satin"],
  duneShape: ["satin"],
  turbulence: ["satin"],
  relief: ["satin"],
  waveLayers: ["sliced"],
  spacing: ["sliced"],
  barWidth: ["sliced"],
  ribbonHeight: ["sliced"],
  spread: ["sliced"],
  waveHeight: ["sliced"],
  cuts: ["sliced"],
  ribbonWidth: ["bends"],
  ribbonCount: ["bends"],
  waveCount: ["sliced"],
  twist: ["drape"],
  fold: ["drape"],
  bend: ["veil", "bends", "iridescent"],
  detail: ["bends", "iridescent"],
  angle: ["sheen", "sliced", "veil", "bends", "iridescent"],
  tilt: ["satin"],
  eyeHeight: ["satin"],
  zoom: ["satin"],
  recede: ["sliced"],
  curve: ["sliced"],
  position: ["sliced"],
  blur: ["sliced"],
  lean: ["satin", "bends", "iridescent"],
  color3: ["sheen", "satin", "sliced", "veil", "bends", "iridescent"],
  color4: ["sliced", "bends", "iridescent"],
  color5: ["sliced", "bends", "iridescent"],
  shineColor: ["sheen"],
  horizonColor: ["satin"],
  crestColor: ["satin"],
  hueShift: ["iridescent"],
  saturation: ["iridescent"],
  contrast: ["iridescent"],
  shine: ["sheen", "satin", "veil", "iridescent", "drape"],
  softness: ["drape"],
  lightAngle: ["satin"],
  haze: ["satin"],
  sway: ["sheen"],
  swell: ["satin"],
  reverse: ["sliced"],
  flow: ["veil"],
  turn: ["bends"],
  heading: ["drape"],
  stir: ["iridescent"],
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
