// What the site's playground needs to know about each mode. Never installed.
import { controls } from "./controls.ts";

const all = Object.keys(controls.shape);
const menuOnly = ["dim", "pullBack", "stretch", "autoplay"];
const galleryOnly = ["columns", "pitchLimit"];

/** The controls each mode uses. */
export const controlsByMode: Readonly<Record<string, readonly string[]>> = {
  gallery: all.filter((name) => !menuOnly.includes(name)),
  menu: all.filter((name) => !galleryOnly.includes(name)),
};
