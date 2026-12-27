import { z } from "zod";

/**
 * The `meta` fields of a motion-library item: its family, tags, reduced-motion form, the controls
 * its playground offers and its named presets. The controls are generated from the item's props
 * schema, so they always match the props the item takes.
 */

/** The families effects are grouped in. */
export const effectFamily = z.enum([
  "text",
  "backgrounds",
  "cards",
  "carousels",
  "scroll",
  "pointer",
  "navigation",
  "showpieces",
  "feedback",
  "controls",
  "component-effects",
]);
export type EffectFamily = z.infer<typeof effectFamily>;

/** The groups backgrounds are sorted in. */
export const backgroundGroup = z.enum(["dots-grids", "light-colour", "shaders", "kolam-originals"]);
export type BackgroundGroup = z.infer<typeof backgroundGroup>;

/** A theme colour token name such as `accent` or `chart-1`. Never a raw colour. */
export const colorTokenName = z
  .string()
  .regex(
    /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/,
    "Use a theme colour token name such as accent or chart-1, never a raw colour.",
  );

/** A JavaScript prop name: `maxTilt`, `as`, `children`. */
const propName = z.string().regex(/^[A-Za-z_$][\w$]*$/, "Use the prop's name, such as maxTilt.");

/** One choice of a select or colour control, with the label the playground shows. */
export const controlOption = z.object({
  value: z.union([z.string(), z.number()]),
  label: z.string().min(1),
});
export type ControlOption = z.infer<typeof controlOption>;

const shared = {
  prop: propName,
  label: z.string().min(1),
  /** The heading the control sits under in the playground, such as "Movement". */
  group: z.string().min(1).optional(),
};

const sliderControl = z.object({
  ...shared,
  control: z.literal("slider"),
  default: z.number(),
  min: z.number(),
  max: z.number(),
  step: z.number().positive(),
  /** Written after the value, such as `%`, `px` or `ms`. */
  unit: z.string().optional(),
});

const selectControl = z.object({
  ...shared,
  control: z.literal("select"),
  default: z.union([z.string(), z.number()]),
  options: z.array(controlOption).min(2),
});

const toggleControl = z.object({
  ...shared,
  control: z.literal("toggle"),
  default: z.boolean(),
});

const textControl = z.object({
  ...shared,
  control: z.literal("text"),
  default: z.string(),
  /** The longest text it takes. */
  max: z.number().int().positive().optional(),
});

const colorControl = z.object({
  ...shared,
  control: z.literal("color-token"),
  default: colorTokenName,
  options: z.array(controlOption.extend({ value: colorTokenName })).min(1),
});

/**
 * One control in an effect's playground: a slider for a number, a select for a set of values, a
 * toggle for a boolean, a text field, or a colour: the theme tokens it offers, where a playground
 * may also let people pick a colour of their own.
 */
export const effectControl = z
  .discriminatedUnion("control", [
    sliderControl,
    selectControl,
    toggleControl,
    textControl,
    colorControl,
  ])
  .superRefine((control, context) => {
    if (control.control === "slider") {
      if (control.min >= control.max) {
        context.addIssue({ code: "custom", message: `${control.prop}: min must be below max.` });
      } else if (control.default < control.min || control.default > control.max) {
        context.addIssue({
          code: "custom",
          message: `${control.prop}: the default ${control.default} is outside ${control.min} to ${control.max}.`,
        });
      }
    }
    if (control.control === "select" || control.control === "color-token") {
      const values = control.options.map((option) => option.value);
      if (!values.includes(control.default)) {
        context.addIssue({
          code: "custom",
          message: `${control.prop}: the default ${JSON.stringify(control.default)} isn't one of its options.`,
        });
      }
    }
  });
export type EffectControl = z.infer<typeof effectControl>;
export type EffectControlKind = EffectControl["control"];

/**
 * A named preset: ready-made settings the item's `preset` prop takes by name. `values` holds only
 * the props that differ from the defaults.
 */
export const effectPreset = z.object({
  name: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase preset name such as slow-train.")
    .refine((name) => name !== "playground", "No preset can be named playground."),
  label: z.string().min(1),
  values: z.record(propName, z.union([z.string(), z.number(), z.boolean()])),
});
export type EffectPreset = z.infer<typeof effectPreset>;

/** Whether a control can be set to a value. A colour takes the theme tokens it offers. */
function takes(control: EffectControl, value: unknown): boolean {
  switch (control.control) {
    case "slider":
      return typeof value === "number" && value >= control.min && value <= control.max;
    case "toggle":
      return typeof value === "boolean";
    case "text":
      return typeof value === "string" && value.length <= (control.max ?? Infinity);
    default:
      return control.options.some((option) => option.value === value);
  }
}

/**
 * Problems with an item's presets: a name used twice, a first preset that changes anything (it is
 * the item's defaults), or a value its controls can't show. Colours are theme tokens, never raw.
 */
export function presetProblems(
  presets: readonly EffectPreset[],
  controls: readonly EffectControl[],
): string[] {
  const problems: string[] = [];
  const names = new Set<string>();
  presets.forEach((preset, index) => {
    const at = `preset ${preset.name}`;
    if (names.has(preset.name)) problems.push(`${at}: there is more than one.`);
    names.add(preset.name);
    for (const [prop, value] of Object.entries(preset.values)) {
      const control = controls.find((candidate) => candidate.prop === prop);
      if (!control) {
        problems.push(`${at}: ${prop} has no control.`);
      } else if (index === 0 && value !== control.default) {
        problems.push(`${at}: the first preset is the item's defaults, so ${prop} can't change.`);
      } else if (!takes(control, value)) {
        problems.push(`${at}: ${prop} can't be ${JSON.stringify(value)}.`);
      }
    }
  });
  return problems;
}

/**
 * The quiet zone every background keeps behind its text: these four props, in this order, with
 * the values the first must offer.
 */
export const quietZoneProps = ["quietZone", "quietPadding", "quietFeather", "quietShape"] as const;
const quietZoneModes = ["soft", "clear"] as const;

/** What a background's controls and `meta` lack: its quiet zone, or a way to draw any moment. */
function backgroundProblems(meta: {
  controls: readonly EffectControl[];
  drawsMoments?: true | undefined;
}): { at: string; message: string }[] {
  const problems: { at: string; message: string }[] = [];
  const missing = quietZoneProps.filter(
    (prop) => !meta.controls.some((control) => control.prop === prop),
  );
  if (missing.length > 0) {
    problems.push({
      at: "controls",
      message: `A background needs a quiet zone for its text, so add controls for ${missing.join(", ")}.`,
    });
  }
  const zone = meta.controls.find((control) => control.prop === "quietZone");
  const offered = zone?.control === "select" ? zone.options.map((option) => option.value) : [];
  if (zone && !quietZoneModes.every((mode) => offered.includes(mode))) {
    problems.push({
      at: "controls",
      message: `quietZone: offer at least ${quietZoneModes.join(" and ")}.`,
    });
  }
  if (!meta.drawsMoments) {
    problems.push({
      at: "drawsMoments",
      message:
        "A background must be able to draw any moment at any size. Set drawsMoments to true once it can.",
    });
  }
  return problems;
}

/** What every motion-library item carries in `meta`. */
export const motionLibraryMeta = z
  .object({
    family: effectFamily,
    /** Which group a background belongs to. Backgrounds only. */
    group: backgroundGroup.optional(),
    /** Such as `3d`, `pointer`, `scroll` or `webgl`. */
    tags: z.array(kebabTag()),
    /** A background that can draw any moment at any size, which every one must. Backgrounds only. */
    drawsMoments: z.literal(true).optional(),
    /** What the item shows with reduced motion, as one sentence. */
    reducedMotion: z.string().trim().min(1),
    controls: z.array(effectControl),
    /** Its named presets, the first of them its defaults. An item with controls needs them. */
    presets: z.array(effectPreset).optional(),
  })
  .superRefine((meta, context) => {
    if (meta.family === "backgrounds" && !meta.group) {
      context.addIssue({
        code: "custom",
        path: ["group"],
        message: `A background needs a group: ${backgroundGroup.options.join(", ")}.`,
      });
    }
    if (meta.family !== "backgrounds" && meta.group) {
      context.addIssue({
        code: "custom",
        path: ["group"],
        message: "Only backgrounds have a group.",
      });
    }
    if (meta.family === "backgrounds") {
      for (const { at, message } of backgroundProblems(meta))
        context.addIssue({ code: "custom", path: [at], message });
    }
    const seen = new Set<string>();
    for (const control of meta.controls) {
      if (!control.group) {
        context.addIssue({
          code: "custom",
          path: ["controls"],
          message: `${control.prop} needs a group, such as "Movement", for its heading.`,
        });
      }
      if (seen.has(control.prop)) {
        context.addIssue({
          code: "custom",
          path: ["controls"],
          message: `${control.prop} has more than one control.`,
        });
      }
      seen.add(control.prop);
    }
    const presets = meta.presets ?? [];
    if (presets.length === 0 && meta.controls.length > 0) {
      context.addIssue({
        code: "custom",
        path: ["presets"],
        message: "Give it a preset: the first is the item's defaults.",
      });
    }
    for (const message of presetProblems(presets, meta.controls)) {
      context.addIssue({ code: "custom", path: ["presets"], message });
    }
  });
export type MotionLibraryMeta = z.infer<typeof motionLibraryMeta>;

function kebabTag() {
  return z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase tag such as 3d.");
}

/** The fields that mark an item as part of the motion library. */
const markers = ["family", "reducedMotion", "controls", "presets"] as const;

/**
 * True when an item's `meta` marks it as a motion-library item: it has a family, a reduced-motion
 * form, controls or presets. Such an item must carry all of them, except that one with no
 * controls needs no presets.
 */
export function isMotionLibraryMeta(meta: Readonly<Record<string, unknown>> | undefined): boolean {
  return meta !== undefined && markers.some((field) => meta[field] !== undefined);
}
