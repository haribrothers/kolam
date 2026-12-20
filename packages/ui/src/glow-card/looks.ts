// What the site's playground needs to know about each light. Never installed.
import { controls } from "./controls.ts";

/** The controls both lights use; the rest belong to the pulli dots. */
const shared = ["light", "glowSize", "intensity", "glow"];
const all = Object.keys(controls.shape);

/** The controls each light uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByLight: Readonly<Record<string, readonly string[]>> = {
  soft: shared,
  pulli: all,
};
