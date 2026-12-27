// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  weave: z
    .enum(["plain", "twill", "diamond"])
    .default("plain")
    .meta({ label: "Weave", group: "Cloth" }),
  size: z
    .number()
    .int()
    .min(6)
    .max(40)
    .default(14)
    .meta({ label: "Thread size", group: "Cloth", unit: "px" }),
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
    .default("chart-3")
    .meta({ label: "Third colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Strength", group: "Colour" }),
  speed: z
    .enum(["normal", "slow", "fast"])
    .default("normal")
    .meta({ label: "Speed", group: "Movement" }),
  ...quietControls,
});
