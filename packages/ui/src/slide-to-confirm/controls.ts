// The props the playground tunes. The registry build turns this schema into the item's
// meta.controls and checks it against the props in styles.ts.
import { z } from "zod";
import { colorTokens } from "../../system/color.ts";

const surfaces = [
  "muted",
  "primary",
  "success",
  "danger",
  "accent-subtle",
  "success-subtle",
  "danger-subtle",
  ...colorTokens,
] as const;
const colour = (label: string, fallback: (typeof surfaces)[number]) =>
  z.enum(surfaces).default(fallback).meta({ label, group: "Colour", control: "color-token" });

export const controls = z.object({
  label: z
    .string()
    .min(1)
    .max(40)
    .default("Slide to pay")
    .meta({ label: "Label", group: "Content" }),
  doneLabel: z
    .string()
    .min(1)
    .max(30)
    .default("Paid")
    .meta({ label: "Done label", group: "Content" }),
  errorLabel: z
    .string()
    .min(1)
    .max(50)
    .default("Payment didn't go through")
    .meta({ label: "Error label", group: "Content" }),
  icon: z
    .enum(["arrow", "chevrons", "dot", "none"])
    .default("arrow")
    .meta({
      label: "Icon",
      group: "Content",
      optionLabels: { arrow: "Arrow", chevrons: "Chevrons", dot: "Kolam dot", none: "None" },
    }),
  style: z
    .enum(["slide", "sling"])
    .default("slide")
    .meta({ label: "Style", group: "Look", optionLabels: { slide: "Slide", sling: "Sling" } }),
  size: z
    .enum(["md", "sm", "lg"])
    .default("md")
    .meta({
      label: "Size",
      group: "Look",
      optionLabels: { sm: "Small", md: "Medium", lg: "Large" },
    }),
  width: z
    .number()
    .int()
    .min(240)
    .max(480)
    .multipleOf(8)
    .default(320)
    .meta({ label: "Width", group: "Look", unit: "px" }),
  radius: z
    .enum(["pill", "card", "control", "badge", "none", "custom"])
    .default("pill")
    .meta({
      label: "Corners",
      group: "Look",
      optionLabels: {
        pill: "Pill",
        card: "Card",
        control: "Control",
        badge: "Badge",
        none: "Square",
        custom: "Custom",
      },
    }),
  customRadius: z
    .number()
    .int()
    .min(0)
    .max(40)
    .default(14)
    .meta({ label: "Custom corners", group: "Look", unit: "px" }),
  labelEffect: z
    .enum(["fade", "wipe", "shimmer"])
    .default("fade")
    .meta({
      label: "Label effect",
      group: "Look",
      optionLabels: { fade: "Fade as it passes", wipe: "Wipe", shimmer: "Shimmer at rest" },
    }),
  trackColor: colour("Track", "muted"),
  handleColor: colour("Handle", "primary"),
  successColor: colour("Success", "success"),
  dangerColor: colour("Error", "danger"),
  threshold: z
    .number()
    .int()
    .min(50)
    .max(100)
    .default(85)
    .meta({ label: "Confirms at", group: "Feel", unit: "%" }),
  returnBounce: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.35)
    .meta({ label: "Return bounce", group: "Feel" }),
  snapSpeed: z
    .enum(["base", "quick", "slow"])
    .default("base")
    .meta({
      label: "Snap to the end",
      group: "Feel",
      optionLabels: { quick: "Quick", base: "Base", slow: "Slow" },
    }),
  resistance: z
    .number()
    .min(0)
    .max(1)
    .multipleOf(0.05)
    .default(0.2)
    .meta({ label: "Resistance near the end", group: "Feel" }),
  landingDip: z
    .number()
    .min(0)
    .max(0.12)
    .multipleOf(0.01)
    .default(0.04)
    .meta({ label: "Landing dip", group: "Feel" }),
  hold: z
    .number()
    .int()
    .min(0)
    .max(8000)
    .multipleOf(100)
    .default(2400)
    .meta({ label: "Done stays for (0 stays)", group: "Feel", unit: "ms" }),
  armAt: z
    .number()
    .int()
    .min(20)
    .max(160)
    .multipleOf(4)
    .default(56)
    .meta({ label: "Arms at", group: "Sling", unit: "px" }),
  maxPull: z
    .number()
    .int()
    .min(40)
    .max(200)
    .multipleOf(2)
    .default(110)
    .meta({ label: "Longest pull", group: "Sling", unit: "px" }),
  recoil: z
    .number()
    .min(0)
    .max(2)
    .multipleOf(0.05)
    .default(0.8)
    .meta({ label: "Recoil", group: "Sling" }),
  axis: z
    .enum(["any", "horizontal", "vertical"])
    .default("any")
    .meta({
      label: "Axis",
      group: "Sling",
      optionLabels: { any: "Any", horizontal: "Horizontal", vertical: "Vertical" },
    }),
  burst: z
    .enum(["pulli", "petals", "none"])
    .default("pulli")
    .meta({
      label: "Burst",
      group: "Sling",
      optionLabels: { pulli: "Pulli dots", petals: "Petals", none: "None" },
    }),
  burstCount: z
    .number()
    .int()
    .min(3)
    .max(24)
    .default(10)
    .meta({ label: "Burst pieces", group: "Sling" }),
  tapSends: z.boolean().default(false).meta({ label: "A tap sends", group: "Sling" }),
});
