// What the site's playground needs to know about each style. Never installed.
import { pulliTrailHomes } from "./presets.ts";

const always = ["style", "size", "length", "lag", "color", "color2"];

/** The controls each style uses. The playground leaves the rest out, as they would do nothing. */
export const controlsByStyle: Readonly<Record<string, readonly string[]>> = {
  pulli: [...always, "clickBurst"],
  thread: [...always, "clickBurst"],
  glow: [...always, "clickBurst"],
  smoke: [...always, "clickBurst"],
  swarm: [...always, "clickBurst"],
  blob: [...always, "finish"],
  pixel: [...always, "clickBurst"],
  image: [...always, "clickBurst"].filter((name) => !name.startsWith("color")),
  ribbon: [...always, "ribbons", "clickBurst"],
  text: [...always, "text", "textMode", "clickBurst"],
  cross: [...always, "clickBurst"].filter((name) => name !== "length"),
};

export const homes = pulliTrailHomes;
