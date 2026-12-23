// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only the glass uses. */
const glassOnly = ["glass", "tint", "color", "shadow"];

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = {
  zoom: Object.keys(controls.shape).filter((name) => !glassOnly.includes(name)),
  glass: Object.keys(controls.shape),
};
