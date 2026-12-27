// What the site's playground needs to know about each shape. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);
const curvedOnly = ["bend", "wave"];

/** The controls each shape uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByShape: Readonly<Record<string, readonly string[]>> = {
  flat: all.filter((name) => !curvedOnly.includes(name)),
  // A mirror image under an arc would cross the cards beside it.
  curved: all.filter((name) => name !== "reflection"),
};
