// The quiet zone's playground controls, the same four for every background. A background's
// controls.ts spreads them last, so they sit together at the end of its panel.
import { z } from "zod";

export const quietControls = {
  quietZone: z
    .enum(["soft", "clear", "off"])
    .default("soft")
    .meta({ label: "Quiet zone", group: "Text", optionLabels: { off: "Off, unprotected" } }),
  quietPadding: z
    .number()
    .int()
    .min(0)
    .max(96)
    .multipleOf(4)
    .default(16)
    .meta({ label: "Quiet padding", group: "Text", unit: "px" }),
  quietFeather: z
    .number()
    .int()
    .min(0)
    .max(240)
    .multipleOf(10)
    .default(80)
    .meta({ label: "Quiet feather", group: "Text", unit: "px" }),
  quietShape: z
    .enum(["ellipse", "box"])
    .default("ellipse")
    .meta({ label: "Quiet shape", group: "Text" }),
};
