// What the site's playground needs to know about each view. Never installed.
import { controls } from "./controls.ts";

const landscapeOnly = [
  "elevation",
  "tilt",
  "heading",
  "nearRow",
  "depthBlur",
  "haze",
  "lean",
  "clickStyle",
  "markers",
];
const all = Object.keys(controls.shape);

/** The controls each view uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByView: Readonly<Record<string, readonly string[]>> = {
  landscape: all,
  map: all.filter((name) => !landscapeOnly.includes(name)),
};
