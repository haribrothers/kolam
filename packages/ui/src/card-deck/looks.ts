// What the site's playground needs to know about each layout. Never installed.
import { controls } from "./controls.ts";

const without = (...names: string[]) =>
  Object.keys(controls.shape).filter((name) => !names.includes(name));

/** The controls each layout uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByLayout: Readonly<Record<string, readonly string[]>> = {
  pile: without("spread"),
  fan: without("step", "mess"),
};
