// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  mode: ["round"],
  rings: ["round"],
  spokes: ["round"],
  ticks: ["round"],
  tilt: ["round"],
  centerX: ["round"],
  centerY: ["round"],
  direction: ["lines"],
  density: ["lines"],
  waveCount: ["lines"],
  waveHeight: ["lines"],
  gridOpacity: ["round"],
  fringe: ["lines"],
  screenLines: ["lines"],
  contacts: ["round"],
  clutter: ["round"],
  pointSize: ["round"],
  scanSpeed: ["lines"],
  scanGap: ["lines"],
  pointerEffect: ["lines"],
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
