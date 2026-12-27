// What the site's playground needs to know about each path. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);
const without = (...names: string[]) => all.filter((name) => !names.includes(name));

/** The controls each path uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByPath: Readonly<Record<string, readonly string[]>> = {
  // A circle looks the same however it is turned, and only an ellipse has a back.
  circle: without("depth", "tilt"),
  ellipse: all,
  sikku: without("depth"),
  lotus: without("depth"),
};
