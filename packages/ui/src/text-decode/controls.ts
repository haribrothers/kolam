// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts. `text` has no default of its own,
// so the default here is the playground's sample.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const colour = (label: string) => ({ label, group: "Colour", control: "color-token" }) as const;

export const controls = z.object({
  text: z.string().min(1).max(80).default("Theme published").meta({ label: "Text", group: "Text" }),
  as: z
    .enum(["span", "p", "h1", "h2", "h3", "h4"])
    .default("span")
    .meta({
      label: "Element",
      group: "Text",
      optionLabels: { span: "span", p: "p", h1: "h1", h2: "h2", h3: "h3", h4: "h4" },
    }),
  effect: z
    .enum(["decode", "roll", "flip", "fade", "signal", "static"])
    .default("decode")
    .meta({ label: "Effect", group: "Style" }),
  rollDirection: z
    .enum(["up", "down", "left", "right"])
    .default("up")
    .meta({ label: "Roll direction", group: "Style" }),
  smear: z.boolean().default(false).meta({ label: "Trail while rolling", group: "Style" }),
  signalMode: z
    .enum(["shift", "sweep"])
    .default("sweep")
    .meta({
      label: "Signal",
      group: "Style",
      optionLabels: { shift: "Bands shift", sweep: "Band sweeps down" },
    }),
  signalStrength: z
    .number()
    .min(0)
    .max(24)
    .multipleOf(1)
    .default(8)
    .meta({ label: "Signal offset", group: "Style", unit: "px" }),
  split: z
    .number()
    .min(0)
    .max(8)
    .multipleOf(1)
    .default(2)
    .meta({ label: "Colour split", group: "Style", unit: "px" }),
  stripSize: z
    .number()
    .min(2)
    .max(16)
    .multipleOf(1)
    .default(4)
    .meta({ label: "Strip size", group: "Style", unit: "px" }),
  stripRange: z
    .number()
    .min(1)
    .max(24)
    .multipleOf(1)
    .default(8)
    .meta({ label: "Strip range", group: "Style", unit: "px" }),
  stripDirection: z
    .enum(["horizontal", "vertical", "both"])
    .default("horizontal")
    .meta({ label: "Strip direction", group: "Style" }),
  hoverIntensity: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.1)
    .default(0.6)
    .meta({ label: "Static under the pointer", group: "Style" }),
  glyphs: z
    .enum(["letters", "digits", "symbols", "own", "tamil", "pulli", "custom"])
    .default("letters")
    .meta({
      label: "Glyph set",
      group: "Glyphs",
      optionLabels: {
        letters: "Letters",
        digits: "Digits",
        symbols: "Symbols",
        own: "The text's own letters",
        tamil: "Tamil letters",
        pulli: "Pulli dots",
        custom: "Custom",
      },
    }),
  customGlyphs: z
    .string()
    .min(1)
    .max(40)
    .default("◇◆✦✧")
    .meta({ label: "Custom glyphs", group: "Glyphs" }),
  steps: z
    .number()
    .min(0)
    .max(30)
    .multipleOf(1)
    .default(6)
    .meta({ label: "Steps", group: "Glyphs" }),
  font: z
    .enum(["inherit", "mono"])
    .default("inherit")
    .meta({
      label: "Font while cycling",
      group: "Glyphs",
      optionLabels: { inherit: "The text's own", mono: "Mono" },
    }),
  order: z
    .enum(["start", "end", "centre", "random", "all"])
    .default("start")
    .meta({
      label: "Order",
      group: "Timing",
      optionLabels: {
        start: "From start",
        end: "From end",
        centre: "From centre",
        random: "Random",
        all: "All at once",
      },
    }),
  stagger: z
    .number()
    .min(0)
    .max(200)
    .multipleOf(1)
    .default(28)
    .meta({ label: "Stagger", group: "Timing", unit: "ms" }),
  maxDelay: z
    .number()
    .min(0)
    .max(3000)
    .multipleOf(50)
    .default(900)
    .meta({ label: "Longest random wait", group: "Timing", unit: "ms" }),
  speed: z
    .number()
    .min(30)
    .max(250)
    .multipleOf(5)
    .default(50)
    .meta({ label: "Time per step", group: "Timing", unit: "ms" }),
  duration: z
    .number()
    .min(80)
    .max(1500)
    .multipleOf(20)
    .default(260)
    .meta({ label: "Landing", group: "Timing", unit: "ms" }),
  easing: z
    .enum(["smooth", "snappy", "overshoot"])
    .default("smooth")
    .meta({ label: "Easing", group: "Timing" }),
  loop: z.boolean().default(false).meta({ label: "Loop", group: "Timing" }),
  loopDelay: z
    .number()
    .min(500)
    .max(10000)
    .multipleOf(100)
    .default(3000)
    .meta({ label: "Rest between loops", group: "Timing", unit: "ms" }),
  cyclingColor: z.enum(colorTokens).default("accent").meta(colour("While cycling")),
  cyclingOpacity: z
    .number()
    .min(0.2)
    .max(1)
    .multipleOf(0.05)
    .default(0.7)
    .meta({ label: "Glyph strength", group: "Colour" }),
  settleFrom: z.enum(colorTokens).default("accent").meta(colour("Lands in")),
  settleTo: z.enum(colorTokens).default("foreground").meta(colour("Settles to")),
  echo1: z.enum(colorTokens).default("chart-1").meta(colour("First signal copy")),
  echo2: z.enum(colorTokens).default("chart-2").meta(colour("Second signal copy")),
  trigger: z
    .enum(["in-view", "load", "hover", "click"])
    .default("in-view")
    .meta({
      label: "Trigger",
      group: "Trigger",
      optionLabels: { "in-view": "In view", load: "On load", hover: "Hover", click: "Click" },
    }),
  clickMode: z
    .enum(["once", "toggle"])
    .default("once")
    .meta({
      label: "Click",
      group: "Trigger",
      optionLabels: { once: "Decodes again", toggle: "Scrambles and decodes" },
    }),
  radius: z
    .number()
    .min(0)
    .max(200)
    .multipleOf(20)
    .default(0)
    .meta({ label: "Hover radius", group: "Trigger", unit: "px" }),
  intro: z.boolean().default(true).meta({ label: "Starts scrambled", group: "Trigger" }),
});
