// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles of the image use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  quality: ["ripple"],
  brushSize: ["ripple"],
  swirl: ["ripple"],
  rings: ["ripple"],
  spread: ["ripple"],
  trailGap: ["ripple"],
  clickStrength: ["ripple"],
  glint: ["ripple"],
  glintColor: ["ripple"],
  tint: ["ripple"],
  tintAmount: ["ripple"],
  cells: ["grid"],
  pointerSize: ["grid"],
  mode: ["grid"],
  softness: ["grid"],
  sensitivity: ["turbulence"],
  detail: ["turbulence"],
  patternSize: ["turbulence"],
  flow: ["turbulence"],
  fray: ["turbulence"],
  seed: ["turbulence"],
  reach: ["turbulence"],
  travel: ["turbulence"],
  tilt: ["turbulence"],
  radius: ["turbulence"],
};

/** What only the words use. */
const words = ["text", "speed", "lens", "bendSize", "warp", "warpSize", "edgeLight", "color"];

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.style
    .unwrap()
    .options.map((style) => [
      style,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(style) ?? true),
    ]),
);

/** Controls that mean something only for the image, or only for the words. */
export const controlsWith: Readonly<Record<string, { prop: string; values: readonly string[] }>> =
  Object.fromEntries([
    ...["style", ...Object.keys(own)].map((name) => [name, { prop: "target", values: ["image"] }]),
    ...words.map((name) => [name, { prop: "target", values: ["text"] }]),
  ]);
