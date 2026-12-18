// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

/** The pattern's colours: the quiet neutrals first, then the theme colour tokens. */
const patternColors = ["faint-foreground", "muted-foreground", "border", ...colorTokens] as const;

export const controls = z.object({
  kind: z
    .enum(["pulli", "dot", "grid", "kolam", "hexagon"])
    .default("pulli")
    .meta({ label: "Kind", group: "Shape" }),
  size: z
    .number()
    .int()
    .min(12)
    .max(80)
    .multipleOf(4)
    .default(24)
    .meta({ label: "Size", group: "Shape", unit: "px" }),
  thickness: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.5)
    .default(1)
    .meta({ label: "Thickness", group: "Shape", unit: "px" }),
  fade: z
    .enum(["none", "edges"])
    .default("none")
    .meta({ label: "Fade", group: "Shape", optionLabels: { edges: "At the edges" } }),
  color: z
    .enum(patternColors)
    .default("faint-foreground")
    .meta({ label: "Colour", group: "Colour", control: "color-token" }),
  ...quietControls,
});
