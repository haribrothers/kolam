import type { CodeSource } from "./live-playground/code.ts";

/**
 * What the 3D effects' playgrounds show and write around their controls: a model with its poster, a
 * made-up attendee and the words a screen reader gets.
 */

export const lampModel = {
  src: "/samples/models/brass-lamp.glb",
  alt: "Brass oil lamp with four wicks",
  poster: "/samples/models/brass-lamp.webp",
} as const;

export const attendee = { name: "Anjali Rao", role: "Design engineer" } as const;

export const particleLabel = "A lotus, then an oil lamp";

const written = (props: Readonly<Record<string, string>>) =>
  Object.entries(props).map(([name, value]) => `${name}="${value}"`);

export const depthCode: Readonly<Record<string, Partial<CodeSource>>> = {
  "model-stage": { fixed: written(lampModel) },
  "kolam-3d": { element: "Kolam3D" },
  // Its photo is written only once its address is filled in.
  "badge-swing": { fixed: written(attendee), alwaysWrite: ["event", "strapText"] },
  "particle-morph": { fixed: [`label="${particleLabel}"`] },
};
