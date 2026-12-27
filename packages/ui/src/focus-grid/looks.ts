// What the site's playground needs to know about each way the other cards step back. Never installed.
import { controls } from "./controls.ts";

const without = (...names: string[]) =>
  Object.keys(controls.shape).filter((name) => !names.includes(name));

/** The controls each one uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByDimStyle: Readonly<Record<string, readonly string[]>> = {
  fade: without("reveal", "revealSize"),
  greyscale: without("dim"),
};
