// What the site's playground needs to know about each effect. Never installed.
const always = ["effect", "trigger", "swap", "linger"];
const circle = ["radius", "softness"];
const print = ["cell", "invert", "ink", "paper"];

/** The controls each effect uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByEffect: Readonly<Record<string, readonly string[]>> = {
  pulli: [...always, ...circle, ...print, "angle", "mode"],
  stipple: [...always, ...circle, ...print],
  pixel: [...always, "cell", "from", "bounce"],
  blur: [...always, ...circle, "cell"],
  stages: [...always, "cell"],
};
