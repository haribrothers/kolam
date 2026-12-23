// What the site's playground needs to know about each mode. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);

/** The controls each mode uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByWallMode: Readonly<Record<string, readonly string[]>> = {
  drift: all,
  // Its rows keep their distance, so none may go faster than another.
  fly: all.filter((name) => name !== "variance"),
};
