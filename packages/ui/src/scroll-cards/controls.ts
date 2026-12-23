// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  offset: number(0, 40, 1, 12).meta({ label: "Offset", group: "Pile", unit: "px" }),
  scale: number(0.85, 1, 0.01, 0.96).meta({ label: "Scale", group: "Pile" }),
  dim: number(0, 0.6, 0.01, 0.15).meta({ label: "Dim", group: "Pile" }),
  blur: number(0, 12, 0.5, 0).meta({ label: "Blur", group: "Pile", unit: "px" }),
  tilt: number(0, 8, 0.5, 0).meta({ label: "Tilt", group: "Pile", unit: "°" }),
  radius: number(0, 48, 1, 20).meta({ label: "Corners", group: "Pile", unit: "px" }),
  distance: number(0, 240, 4, 40).meta({ label: "Distance", group: "Scroll", unit: "px" }),
  top: number(0, 30, 1, 12).meta({ label: "Pins at", group: "Scroll", unit: "%" }),
});
