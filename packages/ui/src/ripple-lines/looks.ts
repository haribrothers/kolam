// What the site's playground needs to know about each mode. Never installed.
import { controls } from "./controls.ts";

/** The controls only one of the modes uses. Ribbons count their lines one ribbon at a time. */
const own: Readonly<Record<string, readonly string[]>> = {
  lines: ["swell"],
  ...Object.fromEntries(
    ["bands", "linesEach", "lineGap", "depthBlur", "bendStrength", "tilt", "spread", "lean"].map(
      (name) => [name, ["float"]],
    ),
  ),
};

/** The controls each mode uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByMode: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.mode
    .unwrap()
    .options.map((mode) => [
      mode,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(mode) ?? true),
    ]),
);
