// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  side: z
    .enum(["bottom", "top", "both"])
    .default("bottom")
    .meta({ label: "Side", group: "Border" }),
  pattern: z
    .enum(["sikku", "lotus", "temple"])
    .default("sikku")
    .meta({ label: "Pattern", group: "Border" }),
  depth: z
    .number()
    .int()
    .min(24)
    .max(160)
    .multipleOf(4)
    .default(48)
    .meta({ label: "Depth", group: "Border", unit: "px" }),
  lineWidth: z
    .number()
    .min(1)
    .max(5)
    .multipleOf(0.5)
    .default(2)
    .meta({ label: "Line width", group: "Border", unit: "px" }),
  color: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Line colour", group: "Colour", control: "color-token" }),
  dotColor: z
    .enum(colorTokens)
    .default("chart-4")
    .meta({ label: "Dot colour", group: "Colour", control: "color-token" }),
  strength: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.9)
    .meta({ label: "Strength", group: "Colour" }),
  ...quietControls,
});
