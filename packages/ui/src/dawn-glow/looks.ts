// What the site's playground needs to know about each shape. Never installed.
import { controls } from "./controls.ts";

/** The controls only some shapes use, by the shapes that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  quality: ["curtain", "wave"],
  origin: ["curtain", "bands"],
  height: ["curtain"],
  position: ["wave"],
  waveHeight: ["curtain", "wave"],
  softness: ["curtain"],
  layers: ["curtain"],
  ripple: ["wave"],
  detail: ["wave"],
  spread: ["wave"],
  tilt: ["wave"],
  layerOffset: ["wave"],
  angle: ["bands"],
  bands: ["bands"],
  rainbow: ["wave"],
  intensity: ["bands"],
  colorSpeed: ["wave"],
  followPointer: ["curtain", "wave"],
  pointerPull: ["curtain", "wave"],
  clickEffect: ["curtain", "wave"],
  entrance: ["curtain", "wave"],
};

/** The controls each shape uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByShape: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.shape
    .unwrap()
    .options.map((shape) => [
      shape,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(shape) ?? true),
    ]),
);
