// What the site's playground needs to know about each shape. Never installed.
import { controls } from "./controls.ts";

/** The controls only one of the shapes uses. A room has no horizon. */
const own: Readonly<Record<string, readonly string[]>> = { horizon: ["floor"] };

/** The controls each shape uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByShape: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.shape
    .unwrap()
    .options.map((shape) => [
      shape,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(shape) ?? true),
    ]),
);

/** How the light scans, which shows only while it does. */
export const scanControls = ["scanTo", "scanTime", "scanPause", "scanWidth", "scanTrail"] as const;
