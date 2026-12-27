// What the site's playground needs to know about each source. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);

/** The controls each source uses. The playground leaves the rest out, as they would do nothing. */
export const controlsBySource: Readonly<Record<string, readonly string[]>> = {
  // A shape's particles are spread by how many there are, and a word's by the space between them.
  shape: all.filter((name) => name !== "text" && name !== "density"),
  text: all.filter((name) => name !== "autoplay"),
};
