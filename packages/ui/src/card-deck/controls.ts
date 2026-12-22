// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

export const controls = z.object({
  layout: z.enum(["pile", "fan"]).default("pile").meta({ label: "Layout", group: "Deck" }),
  step: z
    .number()
    .min(4)
    .max(20)
    .multipleOf(1)
    .default(10)
    .meta({ label: "Step", group: "Deck", unit: "px" }),
  mess: z
    .number()
    .min(0)
    .max(8)
    .multipleOf(0.5)
    .default(3)
    .meta({ label: "Untidiness", group: "Deck", unit: "°" }),
  spread: z
    .number()
    .min(10)
    .max(80)
    .multipleOf(2)
    .default(36)
    .meta({ label: "Spread", group: "Deck", unit: "°" }),
  threshold: z
    .number()
    .min(60)
    .max(240)
    .multipleOf(10)
    .default(120)
    .meta({ label: "Drag distance", group: "Movement", unit: "px" }),
  spring: z
    .enum(["gentle", "snappy", "bouncy"])
    .default("gentle")
    .meta({ label: "Spring", group: "Movement" }),
  entrance: z
    .enum(["spring", "none"])
    .default("spring")
    .meta({ label: "Entrance", group: "Movement" }),
});
