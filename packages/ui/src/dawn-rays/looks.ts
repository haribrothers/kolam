// What the site's playground needs to know about each origin. Never installed.
import { controls } from "./controls.ts";

/** Controls that only the pillar uses, and those it doesn't. */
const pillar = [
  "quality",
  "pillarWidth",
  "pillarHeight",
  "angle",
  "twist",
  "detail",
  "turn",
  "flow",
  "bloom",
  "grain",
];
const rays = [
  "spread",
  "length",
  "tilt",
  "rayCount",
  "rayWidth",
  "softness",
  "color3",
  "glow",
  "haze",
  "fade",
  "saturation",
  "sweep",
  "breathing",
  "shimmer",
  "waver",
  "pointerShadow",
  "dust",
  "dustCount",
  "dustSize",
  "dustColor",
  "sparkle",
  "sparkleSize",
];

/** The controls each origin uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.origin
    .unwrap()
    .options.map((origin) => [
      origin,
      Object.keys(controls.shape).filter((name) =>
        origin === "pillar" ? !rays.includes(name) : !pillar.includes(name),
      ),
    ]),
);

/** The dust's own controls show while it is on, and the later colours while they are used. */
export const controlsWith: Readonly<Record<string, { prop: string; values: readonly string[] }>> = {
  ...Object.fromEntries(
    ["dustCount", "dustSize", "dustColor", "sparkle", "sparkleSize"].map((name) => [
      name,
      { prop: "dust", values: ["true"] },
    ]),
  ),
  color2: { prop: "colors", values: ["2", "3"] },
  color3: { prop: "colors", values: ["3"] },
};
