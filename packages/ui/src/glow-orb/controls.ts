// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  style: z.enum(["soft", "glass", "rings"]).default("soft").meta({ label: "Style", group: "Orb" }),
  state: z
    .enum(["idle", "listening", "thinking", "speaking"])
    .default("idle")
    .meta({ label: "State", group: "Orb" }),
  level: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0)
    .meta({ label: "Level", group: "Orb" }),
  size: z
    .number()
    .min(0.2)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Size", group: "Orb" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "First colour", group: "Colour", control: "color-token" }),
  color2: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Second colour", group: "Colour", control: "color-token" }),
  color3: z
    .enum(colorTokens)
    .default("chart-5")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.95)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .number()
    .min(0)
    .max(3)
    .multipleOf(0.1)
    .default(1)
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
