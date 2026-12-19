// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  shape: ["gradient"],
  softness: ["gradient"],
  glyphOpacity: ["gradient"],
  glowOpacity: ["gradient"],
  depthBlur: ["gradient"],
  depth: ["neon"],
  roll: ["neon"],
  viewAngle: ["neon"],
  edgeBlur: ["neon"],
  tilt: ["neon"],
  turn: ["neon"],
  sway: ["neon"],
  trails: ["neon"],
  change: ["neon"],
  color4: ["neon"],
  color5: ["neon"],
  roundScreen: ["terminal"],
  screenLines: ["terminal"],
  vignette: ["terminal"],
  afterglow: ["terminal"],
  swirl: ["terminal"],
  faults: ["terminal"],
  faultShift: ["terminal"],
  pointerHeat: ["terminal"],
  fringe: ["terminal", "neon"],
  flow: ["gradient", "letters"],
  restOpacity: ["letters"],
  restColor: ["letters"],
  spacing: ["letters"],
  changeRate: ["letters"],
  smooth: ["letters"],
  centerFade: ["letters"],
  clickStyle: ["terminal", "gradient", "letters"],
  color2: ["terminal", "gradient", "neon", "letters"],
  color3: ["terminal", "gradient", "neon", "letters"],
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
