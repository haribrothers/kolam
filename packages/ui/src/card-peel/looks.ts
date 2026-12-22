// What the site's playground needs to know about each shape. Never installed.
import { controls } from "./controls.ts";

const without = (...names: string[]) =>
  Object.keys(controls.shape).filter((name) => !names.includes(name));

/** The controls each shape uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByShape: Readonly<Record<string, readonly string[]>> = {
  corner: without("finish", "grab", "width"),
  sticker: without("corner", "curl"),
};
