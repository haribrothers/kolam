// What the site's playground needs to know about each way the caption comes in. Never installed.
import { controls } from "./controls.ts";

/** The controls each one uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByCaption: Readonly<Record<string, readonly string[]>> = {
  slide: Object.keys(controls.shape),
  fade: ["caption", "shade"],
};
