// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);

export const controls = z.object({
  move: z
    .enum(["self", "drag", "scroll", "all"])
    .default("self")
    .meta({
      label: "Moves",
      group: "Movement",
      optionLabels: {
        self: "By itself",
        drag: "By dragging",
        scroll: "With the scroll",
        all: "All three",
      },
    }),
  direction: z.enum(["up", "down"]).default("up").meta({ label: "Direction", group: "Movement" }),
  speed: number(0, 2, 0.1, 0.4).meta({ label: "Speed", group: "Movement", unit: "/s" }),
  turns: number(1, 4, 0.5, 2).meta({ label: "Turns", group: "Spiral" }),
  radius: number(80, 360, 10, 200).meta({ label: "Radius", group: "Spiral", unit: "px" }),
  perTurn: number(4, 14, 1, 8).meta({ label: "Cards in a turn", group: "Spiral" }),
  rise: number(20, 140, 2, 56).meta({ label: "Rise", group: "Spiral", unit: "px" }),
  line: z.boolean().default(false).meta({ label: "Kolam line", group: "Spiral" }),
  cardWidth: number(80, 280, 4, 132).meta({ label: "Card width", group: "Cards", unit: "px" }),
  aspect: z
    .enum(["portrait", "square", "landscape"])
    .default("portrait")
    .meta({ label: "Card shape", group: "Cards" }),
  cardRadius: number(0, 48, 1, 12).meta({ label: "Corners", group: "Cards", unit: "px" }),
  facing: z
    .enum(["viewer", "outward"])
    .default("viewer")
    .meta({ label: "Cards face", group: "Cards" }),
  cardTurn: number(-30, 30, 1, 0).meta({ label: "Card turn", group: "Cards", unit: "°" }),
  frontScale: number(1, 1.6, 0.05, 1.25).meta({
    label: "Front card size",
    group: "Look",
    unit: "×",
  }),
  depthFade: number(0, 1, 0.05, 0.45).meta({ label: "Depth fade", group: "Look" }),
  edgeFade: number(0, 0.5, 0.05, 0.25).meta({ label: "Edge fade", group: "Look" }),
  edgeBlur: number(0, 12, 0.5, 4).meta({ label: "Edge blur", group: "Look", unit: "px" }),
  mono: z.boolean().default(false).meta({ label: "Black and white", group: "Look" }),
  captions: z
    .enum(["front", "none"])
    .default("front")
    .meta({ label: "Captions", group: "Look", optionLabels: { front: "Front card" } }),
});
