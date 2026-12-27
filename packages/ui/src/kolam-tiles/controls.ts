// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";
import { quietControls } from "../../system/quiet-controls.ts";

export const controls = z.object({
  tileSize: z
    .number()
    .int()
    .min(28)
    .max(160)
    .multipleOf(2)
    .default(76)
    .meta({ label: "Tile size", group: "Tiles", unit: "px" }),
  gap: z
    .number()
    .int()
    .min(0)
    .max(24)
    .default(6)
    .meta({ label: "Gap", group: "Tiles", unit: "px" }),
  tileEdge: z.boolean().default(false).meta({ label: "Tile edge", group: "Tiles" }),
  tileFill: z.enum(["none", "subtle"]).default("none").meta({ label: "Tile fill", group: "Tiles" }),
  motif: z
    .enum(["mixed", "lotus", "sikku", "wave", "generated", "all"])
    .default("mixed")
    .meta({ label: "Motif", group: "Tiles", optionLabels: { generated: "Small sikku" } }),
  variety: z
    .enum(["random", "same", "alternate"])
    .default("random")
    .meta({ label: "Variety", group: "Tiles" }),
  rotation: z
    .enum(["random", "none", "alternate"])
    .default("random")
    .meta({ label: "Rotation", group: "Tiles" }),
  seed: z.number().int().min(1).max(9999).default(108).meta({ label: "Seed", group: "Tiles" }),
  lineColor: z
    .enum(colorTokens)
    .default("foreground")
    .meta({ label: "Line colour", group: "Line", control: "color-token" }),
  lineColor2: z
    .enum(colorTokens)
    .default("accent")
    .meta({ label: "Second colour", group: "Line", control: "color-token" }),
  colorUse: z
    .enum(["front", "alternate", "both"])
    .default("front")
    .meta({
      label: "Second colour on",
      group: "Line",
      optionLabels: { front: "Wave front", alternate: "Alternate tiles", both: "Both" },
    }),
  lineWidth: z
    .number()
    .min(0.5)
    .max(4)
    .multipleOf(0.25)
    .default(1.25)
    .meta({ label: "Line width", group: "Line", unit: "px" }),
  strength: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Strength", group: "Line" }),
  dots: z.boolean().default(true).meta({ label: "Dots", group: "Line" }),
  dotSize: z
    .number()
    .min(0.5)
    .max(5)
    .multipleOf(0.25)
    .default(1.75)
    .meta({ label: "Dot size", group: "Line", unit: "px" }),
  wave: z
    .enum(["diagonal", "sweep", "ripple", "spiral", "scatter"])
    .default("diagonal")
    .meta({ label: "Wave", group: "Movement" }),
  speed: z
    .number()
    .min(0.2)
    .max(3)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Speed", group: "Movement" }),
  waveWidth: z
    .number()
    .int()
    .min(1)
    .max(8)
    .default(3)
    .meta({ label: "Wave width", group: "Movement" }),
  redraw: z
    .enum(["draw", "turn", "change", "fade"])
    .default("draw")
    .meta({ label: "Redraw", group: "Movement" }),
  hold: z
    .number()
    .min(0)
    .max(20)
    .multipleOf(0.5)
    .default(5)
    .meta({ label: "Hold", group: "Movement", unit: "s" }),
  breathing: z.boolean().default(false).meta({ label: "Breathing", group: "Movement" }),
  hoverDraw: z.boolean().default(true).meta({ label: "Hover redraws", group: "Pointer" }),
  clickRipple: z.boolean().default(true).meta({ label: "Click ripple", group: "Pointer" }),
  pointerRadius: z
    .number()
    .min(0)
    .max(4)
    .multipleOf(0.25)
    .default(0.75)
    .meta({ label: "Pointer radius", group: "Pointer" }),
  drawIn: z.boolean().default(true).meta({ label: "Draw in", group: "Entrance" }),
  ...quietControls,
});
