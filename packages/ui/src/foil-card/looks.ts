// What the site's playground needs to know about each layout. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);
const noArt = all.filter((name) => name !== "foilThroughArt");

/** The controls each layout uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByLayout: Readonly<Record<string, readonly string[]>> = {
  profile: noArt,
  art: all,
  pass: noArt,
};
