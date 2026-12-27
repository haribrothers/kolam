// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const number = (least: number, most: number, step: number, start: number) =>
  z.number().min(least).max(most).multipleOf(step).default(start);
const share = (start: number) => number(0, 1, 0.05, start);

export const controls = z.object({
  shape: z
    .enum(["drum", "garland", "wheel", "courtyard"])
    .default("drum")
    .meta({ label: "Shape", group: "Shape" }),
  cardWidth: number(100, 320, 4, 196).meta({ label: "Card width", group: "Shape", unit: "px" }),
  aspect: z
    .enum(["square", "portrait", "landscape"])
    .default("square")
    .meta({ label: "Card shape", group: "Shape" }),
  gap: number(0, 80, 2, 24).meta({ label: "Gap", group: "Shape", unit: "px" }),
  bend: share(0).meta({ label: "Bend", group: "Shape" }),
  tilt: number(-30, 30, 1, 6).meta({ label: "Camera tilt", group: "Shape", unit: "°" }),
  depth: number(400, 2400, 50, 1100).meta({ label: "Depth", group: "Shape", unit: "px" }),
  radius: number(0, 32, 1, 14).meta({ label: "Corners", group: "Shape", unit: "px" }),
  autoplay: z
    .enum(["drift", "step", "off"])
    .default("drift")
    .meta({ label: "By itself", group: "Autoplay" }),
  speed: number(2, 40, 1, 8).meta({ label: "Drift speed", group: "Autoplay", unit: "°/s" }),
  interval: number(1, 8, 0.5, 3).meta({ label: "Step every", group: "Autoplay", unit: "s" }),
  direction: z
    .enum(["left", "right"])
    .default("left")
    .meta({ label: "Direction", group: "Autoplay" }),
  pauseOnHover: z.boolean().default(true).meta({ label: "Pause on hover", group: "Autoplay" }),
  draggable: z.boolean().default(true).meta({ label: "Drag to turn", group: "Movement" }),
  momentum: share(0.6).meta({ label: "Momentum", group: "Movement" }),
  snap: z.boolean().default(true).meta({ label: "Snap to a card", group: "Movement" }),
  focusOnClick: z
    .boolean()
    .default(true)
    .meta({ label: "Click brings a card forward", group: "Movement" }),
  stretch: share(0.2).meta({ label: "Lean with speed", group: "Movement" }),
  parallax: share(0.3).meta({ label: "Parallax", group: "Movement" }),
  depthFade: share(0.5).meta({ label: "Depth fade", group: "Look" }),
  innerShade: share(0.5).meta({ label: "Inner shade", group: "Look" }),
  captions: z
    .enum(["front", "all", "none"])
    .default("front")
    .meta({
      label: "Captions",
      group: "Look",
      optionLabels: { front: "Front card", all: "All cards" },
    }),
  frame: z
    .enum(["thin", "dots", "none"])
    .default("thin")
    .meta({
      label: "Frame",
      group: "Look",
      optionLabels: { thin: "Thin line", dots: "Pulli dots" },
    }),
  fadeColor: z
    .enum(["background", ...colorTokens])
    .default("background")
    .meta({ label: "Fade colour", group: "Look", control: "color-token" }),
  intro: z
    .enum(["gather", "rise", "spin", "none"])
    .default("gather")
    .meta({ label: "Entrance", group: "Entrance" }),
});
