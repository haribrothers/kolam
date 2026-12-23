// What the site's playground needs to know about each style. Never installed.
const always = ["style", "text", "intro", "strength", "radius", "speed"];
const inks = ["color", "color2"];

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = {
  trace: [...always, ...inks],
  glow: [...always, ...inks],
  spark: [...always, ...inks],
  liquid: [...always, ...inks],
  jelly: [...always, ...inks],
  blur: always,
};
