// What both styles of the scan share: their three colours and how light becomes ink.
import { tokenColor } from "../../system/color";
import type { ScanSweepLook } from "./styles";

/**
 * For both styles' fragment shaders. `add(hue, a)` puts light of a colour on the pixel and `done()`
 * writes it: on a dark ground lights add up, on a light one they are ink laid over each other.
 */
export const scanInk = `
vec3 uSum = vec3(0);
float uAll = 0.0;
void add(vec3 hue, float a) { uSum += hue * a; uAll += a; }
void done() { o = uDark > 0.5 ? vec4(uSum, 1) : vec4(uSum / max(uAll, 1e-4), 1) * min(uAll, 1.0); }
`;

/** The resting colour, the lit one and the hottest. */
export const scanColors = (look: ScanSweepLook) =>
  [look.color, look.color2, look.color3].map(tokenColor);

/** Seconds it takes to open. */
export const opens = 1.8;

/** Whether the scan runs the usual way: 1, or -1 backwards. */
export const heading = (look: ScanSweepLook) => (look.speed < 0 ? -1 : 1);
