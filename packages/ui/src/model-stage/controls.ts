// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  light: z
    .enum(["studio", "dawn", "dusk", "lamp"])
    .default("studio")
    .meta({ label: "Light", group: "Light", optionLabels: { lamp: "Oil lamps" } }),
  brightness: number(0.4, 1.8, 0.05, 1).meta({ label: "Brightness", group: "Light" }),
  shadow: number(0, 1, 0.05, 0.5).meta({ label: "Shadow", group: "Light" }),
  backdrop: z
    .enum(["none", "room"])
    .default("none")
    .meta({ label: "Backdrop", group: "Light", optionLabels: { room: "The lit room" } }),
  fit: number(0.5, 1, 0.05, 0.75).meta({ label: "Fill the stage", group: "View" }),
  startAngle: number(-180, 180, 5, -25).meta({ label: "First angle", group: "View", unit: "°" }),
  startTilt: number(0, 60, 1, 12).meta({ label: "Seen from above", group: "View", unit: "°" }),
  autoRotate: z.boolean().default(true).meta({ label: "Turn by itself", group: "Movement" }),
  rotateSpeed: number(0, 2, 0.05, 0.5).meta({ label: "Turning speed", group: "Movement" }),
  rotateDelay: number(0, 6, 0.5, 2.5).meta({
    label: "Wait after a drag",
    group: "Movement",
    unit: "s",
  }),
  float: number(0, 1, 0.05, 0.25).meta({ label: "Float", group: "Movement" }),
  lean: number(0, 0.5, 0.05, 0.2).meta({ label: "Lean to the pointer", group: "Movement" }),
  drag: z
    .enum(["free", "turntable"])
    .default("free")
    .meta({
      label: "Drag",
      group: "Hand",
      optionLabels: { free: "Every way", turntable: "Only round" },
    }),
  zoom: z.boolean().default(false).meta({ label: "Zoom", group: "Hand" }),
  intro: z
    .enum(["rise", "spin", "fade", "none"])
    .default("rise")
    .meta({ label: "Entrance", group: "Entrance" }),
});
