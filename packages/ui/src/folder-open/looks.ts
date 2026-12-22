// What the site's playground needs to know about each way the papers come out. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);

/** The controls each one uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = {
  fan: all,
  float: all.filter((name) => name !== "spread"),
};
