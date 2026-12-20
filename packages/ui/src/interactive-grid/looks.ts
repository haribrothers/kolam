// What the site's playground needs to know about each effect. Never installed.
import { controls } from "./controls.ts";

/** The controls only some effects use, by the effects that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  ...Object.fromEntries(
    ["reach", "falloff", "hold", "fadeTime", "fillOpacity", "trail", "twinkle"].map((name) => [
      name,
      ["light"],
    ]),
  ),
  ...Object.fromEntries(
    ["rippleStrength", "rippleSpeed", "rippleSize", "autoRipple", "rippleEvery"].map((name) => [
      name,
      ["ripple"],
    ]),
  ),
  ...Object.fromEntries(
    ["maxAngle", "mode", "mark", "inertia", "scatter", "delay", "markLength", "brush"].map(
      (name) => [name, ["turn"]],
    ),
  ),
  rainbow: ["light", "turn"],
  stretch: ["turn", "spring"],
  bounce: ["turn", "spring"],
  ...Object.fromEntries(
    ["strength", "tension", "returnTime", "swell"].map((name) => [name, ["spring"]]),
  ),
};

/** The controls each effect uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByEffect: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.effect
    .unwrap()
    .options.map((effect) => [
      effect,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(effect) ?? true),
    ]),
);

/** Controls that mean something only for some cells. */
export const controlsByCell: Readonly<Record<string, readonly string[]>> = {
  shape: ["shape"],
  lineStyle: ["square", "line", "shape"],
  roundness: ["square", "line", "shape"],
  gap: ["square", "line", "shape", "cube"],
  lineWidth: ["square", "line", "shape", "cube"],
  fillColor: ["square", "shape"],
  fillOpacity: ["square", "shape"],
  mark: ["line"],
  markLength: ["line"],
  dotSize: ["dot"],
  ...Object.fromEntries(
    ["faceOpacity", "brush", "faceColor", "edgeColor", "shading", "perspective"].map((name) => [
      name,
      ["cube"],
    ]),
  ),
};
