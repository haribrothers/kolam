// What the site's playground needs to know about each transition. Never installed.
import { controls } from "./controls.ts";

/** The controls only some transitions use, by the transitions that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  dragPull: ["bend"],
  shine: ["bend"],
  titleSize: ["bend"],
  imageSize: ["bend"],
  groundColor: ["bend"],
  titleColor: ["bend"],
};

/** The controls each transition uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByTransition: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.transition
    .unwrap()
    .options.map((transition) => [
      transition,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(transition) ?? true),
    ]),
);
