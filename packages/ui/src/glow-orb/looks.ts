// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  currents: ["soft"],
  bleed: ["halo"],
  wobble: ["halo"],
  rimThreads: ["glass"],
  crackle: ["glass"],
  dustCount: ["glass"],
  dustShape: ["glass"],
  fill: ["glass"],
  count: ["filaments", "rings"],
  height: ["filaments"],
  waviness: ["filaments"],
  thickness: ["filaments", "rings"],
  spread: ["filaments"],
  taper: ["filaments", "rings"],
  scale: ["filaments"],
  glass: ["filaments"],
  glassSize: ["filaments"],
  radius: ["rings"],
  spacing: ["rings"],
  rotation: ["rings"],
  tilt: ["rings"],
  tiltX: ["halo"],
  tiltY: ["halo"],
  depth: ["glass"],
  highlight: ["halo"],
  trail: ["halo"],
  alwaysLit: ["halo"],
  flares: ["glass"],
  sparks: ["glass"],
  haze: ["glass"],
  refraction: ["filaments"],
  rim: ["filaments"],
  fringe: ["filaments", "rings"],
  energy: ["filaments"],
  dustMotion: ["glass"],
  dustSpeed: ["glass"],
  sway: ["glass"],
  twinkle: ["glass"],
  motion: ["rings"],
  expansion: ["rings"],
  spin: ["rings"],
  turnOnHover: ["halo"],
  swell: ["rings"],
  pointerLight: ["rings"],
  parallax: ["rings"],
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
