// What the site's playground needs to know about each style. Never installed.
import { controls } from "./controls.ts";

/** The controls only some styles use, by the styles that do. */
const own: Readonly<Record<string, readonly string[]>> = {
  quality: ["beads", "stars", "dashes"],
  fill: ["beads"],
  size: ["powder", "petals", "stars", "beads", "dashes"],
  sizeVariety: ["powder", "petals", "stars", "beads", "flakes"],
  dot: ["powder"],
  flake: ["flakes"],
  pixelSize: ["flakes"],
  minSize: ["beads"],
  maxSize: ["beads"],
  boxDepth: ["beads"],
  layers: ["stars"],
  glow: ["powder", "petals", "stars", "beads", "dashes"],
  flare: ["stars"],
  twinkle: ["powder", "petals", "stars", "beads"],
  depth: ["powder", "petals", "stars", "beads", "flakes"],
  depthBlur: ["powder", "stars"],
  links: ["powder", "petals", "stars", "beads"],
  linkDistance: ["powder", "petals", "stars", "beads"],
  colorSpread: ["powder", "petals", "stars", "beads", "flakes"],
  blendColors: ["dashes"],
  hueSpread: ["stars"],
  finish: ["beads"],
  lightColor: ["beads"],
  lightStrength: ["beads"],
  shadow: ["beads"],
  motion: ["powder", "petals", "stars", "beads"],
  wind: ["powder", "petals", "stars", "beads", "flakes"],
  sway: ["powder", "petals", "stars", "beads", "flakes"],
  gravity: ["powder", "petals", "stars", "beads", "flakes"],
  bounce: ["beads"],
  wallBounce: ["beads"],
  friction: ["beads"],
  heading: ["stars"],
  ringRadius: ["powder", "petals", "stars", "beads", "dashes"],
  ringWidth: ["dashes"],
  ringPull: ["powder", "petals", "stars", "beads", "dashes"],
  rest: ["dashes"],
  waveHeight: ["dashes"],
  waveCount: ["dashes"],
  waveSpeed: ["dashes"],
  pulse: ["dashes"],
  petals: ["powder", "petals", "stars", "beads"],
  turn: ["powder", "petals", "stars", "beads", "dashes"],
  autoMove: ["powder", "petals", "stars", "beads", "dashes"],
  accumulate: ["powder", "petals", "stars", "beads", "flakes"],
  pointerRadius: ["powder", "petals", "stars", "beads", "flakes"],
  pointerSize: ["beads"],
  grab: ["beads"],
};

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = Object.fromEntries(
  controls.shape.style
    .unwrap()
    .options.map((style) => [
      style,
      Object.keys(controls.shape).filter((name) => own[name]?.includes(style) ?? true),
    ]),
);

const still = ["drift", "fall", "rise", "gather"];
const boxed = ["finish", "lightColor", "lightStrength", "shadow", "minSize", "maxSize", "boxDepth"];

/** Controls that mean something only while another one has one of these values. */
export const controlsWith: Readonly<Record<string, { prop: string; values: readonly string[] }>> = {
  ...Object.fromEntries(
    [...boxed, "friction", "wallBounce", "pointerSize", "grab"].map((name) => [
      name,
      { prop: "fill", values: ["box"] },
    ]),
  ),
  ...Object.fromEntries(
    ["motion", "size", "sizeVariety", "twinkle", "pointerRadius"].map((name) => [
      name,
      { prop: "fill", values: ["bowl"] },
    ]),
  ),
  ...Object.fromEntries(
    ["layers", "heading", "hueSpread"].map((name) => [name, { prop: "motion", values: ["fly"] }]),
  ),
  ...Object.fromEntries(
    ["links", "depthBlur"].map((name) => [name, { prop: "motion", values: still }]),
  ),
  ...Object.fromEntries(
    ["ringRadius", "ringPull", "petals", "autoMove"].map((name) => [
      name,
      { prop: "motion", values: ["gather"] },
    ]),
  ),
  ...Object.fromEntries(
    ["wind", "sway"].map((name) => [name, { prop: "motion", values: ["fall", "rise"] }]),
  ),
  turn: { prop: "motion", values: ["gather", "fly"] },
  accumulate: { prop: "motion", values: ["fall"] },
  gravity: { prop: "motion", values: ["fall", "bowl"] },
  bounce: { prop: "motion", values: ["bowl"] },
  linkDistance: { prop: "links", values: ["true"] },
  // The bowl and the box lay their beads out in a pile of their own.
  depth: { prop: "motion", values: [...still, "fly"] },
  // The flight colours its stars by hue spread instead.
  colorSpread: { prop: "motion", values: [...still, "bowl"] },
};
