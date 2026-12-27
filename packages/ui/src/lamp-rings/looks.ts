// What the site's playground needs to know about each motion. Never installed.
import { controls } from "./controls.ts";

/** The controls only some motions use, by the motions that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  expansion: ["pulse", "breathe"],
};

/** The controls each motion uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.motion
    .unwrap()
    .options.map((motion) => [
      motion,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(motion) ?? true),
    ]),
);
