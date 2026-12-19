// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  turn: ["pyramid", "burst"],
  scale: ["pyramid", "shards"],
  height: ["pyramid"],
  baseWidth: ["pyramid"],
  zoom: ["burst"],
  rays: ["burst"],
  rayWidth: ["burst"],
  core: ["burst"],
  bend: ["burst"],
  tileSize: ["mosaic"],
  gap: ["mosaic"],
  roundness: ["mosaic"],
  bevel: ["mosaic"],
  rotation: ["mosaic"],
  scatter: ["mosaic"],
  tileTilt: ["mosaic"],
  swirl: ["mosaic"],
  ripple: ["mosaic"],
  bands: ["pyramid", "mosaic"],
  softness: ["mosaic", "refract"],
  print: ["mosaic"],
  printSize: ["mosaic"],
  count: ["shards"],
  shardSize: ["shards"],
  material: ["shards"],
  placement: ["shards"],
  spread: ["shards", "refract"],
  twist: ["burst", "shards"],
  billow: ["shards"],
  position: ["refract"],
  markers: ["shards"],
  range: ["mosaic"],
  tileColor: ["mosaic"],
  metalColor: ["mosaic"],
  glow: ["pyramid", "burst", "shards"],
  glitter: ["mosaic"],
  sheen: ["mosaic"],
  depthBlur: ["shards"],
  flow: ["burst"],
  lean: ["shards"],
  holdToGather: ["shards"],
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
