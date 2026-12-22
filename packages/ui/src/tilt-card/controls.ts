// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  maxTilt: z
    .number()
    .min(0)
    .max(20)
    .multipleOf(1)
    .default(8)
    .meta({ label: "Max tilt", group: "Tilt", unit: "°" }),
  lift: z
    .number()
    .min(0)
    .max(80)
    .multipleOf(4)
    .default(24)
    .meta({ label: "Lift", group: "Tilt", unit: "px" }),
  axis: z
    .enum(["both", "sideways", "upright"])
    .default("both")
    .meta({
      label: "Direction",
      group: "Tilt",
      optionLabels: { both: "Every way", sideways: "Sideways", upright: "Up and down" },
    }),
  glare: z
    .number()
    .min(0)
    .max(0.35)
    .multipleOf(0.01)
    .default(0.15)
    .meta({ label: "Glare", group: "Light" }),
  glareSize: z
    .number()
    .min(20)
    .max(100)
    .multipleOf(5)
    .default(65)
    .meta({ label: "Glare size", group: "Light", unit: "%" }),
});
