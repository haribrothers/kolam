// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

const without = (...names: string[]) =>
  Object.keys(controls.shape).filter((name) => !names.includes(name));

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = {
  beam: without("sparks"),
  electric: without("tail"),
  star: without("sparks"),
};
