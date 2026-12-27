// What the site's playground needs to know about each lens. Never installed.
import { controls } from "./controls.ts";

/** The controls only the plain grid uses. */
const plain = ["shape", "columns", "rows", "dotColor", "crest", "effect"];
/** The controls the grid and a lens share. */
const shared = ["lens", "dotSize", "waveSpeed", "paused", "clickRipple"];

/** The controls each lens uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByLens: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.lens
    .unwrap()
    .options.map((lens) => [
      lens,
      Object.keys(controls.shape).filter(
        (name) =>
          shared.includes(name) ||
          name.startsWith("quiet") ||
          plain.includes(name) === (lens === "none"),
      ),
    ]),
);
