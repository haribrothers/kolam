// What the site's playground needs to know about each way to move. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);

/** The controls each way to move uses: only a helix that moves by itself has a speed. */
export const controlsByMove: Readonly<Record<string, readonly string[]>> = {
  self: all,
  drag: all.filter((name) => name !== "speed" && name !== "direction"),
  scroll: all.filter((name) => name !== "speed"),
  all,
};
