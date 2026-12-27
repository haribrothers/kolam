// What the site's playground needs to know about each shape. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);
const without = (...names: string[]) => all.filter((name) => !names.includes(name));

/** The controls each shape uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByShape: Readonly<Record<string, readonly string[]>> = {
  drum: all,
  // Its cards always face the viewer, so none of them shows its inside.
  garland: without("innerShade"),
  wheel: all,
  courtyard: without("innerShade"),
};
