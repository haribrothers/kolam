// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  thickness: ["wave"],
  core: ["wave"],
  bend1: ["wave"],
  bend2: ["wave"],
  zoom: ["wave"],
  contrast: ["swirl", "currents"],
  swirl: ["swirl"],
  detail: ["swirl", "currents"],
  pixelSize: ["swirl"],
  waveHeight: ["screen"],
  waveCount: ["screen"],
  tones: ["screen"],
  columns: ["screen"],
  bend: ["currents"],
  angle: ["wave", "currents"],
  offsetX: ["wave", "swirl"],
  offsetY: ["wave", "swirl"],
  color3: ["swirl", "currents"],
  color4: ["currents"],
  color5: ["currents"],
  lighting: ["swirl"],
  speed2: ["wave"],
  opposite: ["wave"],
  turn: ["swirl"],
  finish: ["wave", "swirl", "currents"],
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

/** The controls of the old screen, which do nothing while there is none. */
export const screenControls: readonly string[] = Object.entries(controls.shape)
  .filter(([, control]) => control.meta()?.group === "Screen")
  .map(([name]) => name);
