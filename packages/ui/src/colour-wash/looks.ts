// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  type: ["flow"],
  blend: ["pools"],
  angle: ["flow", "blinds"],
  bands: ["flow"],
  softness: ["flow"],
  fold: ["flow"],
  scale: ["flow"],
  count: ["pools"],
  size: ["pools"],
  reach: ["pools"],
  stickiness: ["pools"],
  stretch: ["pools"],
  wobble: ["pools"],
  outline: ["pools"],
  lineWidth: ["pools"],
  ringCount: ["pools"],
  slats: ["blinds"],
  minSlatWidth: ["blinds"],
  litEdge: ["blinds"],
  relief: ["blinds"],
  recede: ["blinds"],
  bend: ["blinds"],
  mirror: ["blinds"],
  pointerColor: ["pools"],
  lightColor: ["blinds"],
  satin: ["flow"],
  lightSize: ["blinds"],
  lightSoftness: ["blinds"],
  shine: ["blinds"],
  glow: ["blinds"],
  motion: ["pools"],
  sway: ["blinds"],
  colorSpeed: ["blinds"],
  idleLight: ["blinds"],
  slatTurn: ["blinds"],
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
