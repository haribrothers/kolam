import { z } from "zod";

/**
 * The `meta` fields of a motion-library item: its family, tags, reduced-motion form and the
 * controls its playground offers. The controls are generated from the item's props schema, so
 * they always match the props the item takes.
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

const shared = { prop: propName, label: z.string().min(1) };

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
 * toggle for a boolean, a text field, or a colour that takes theme tokens only.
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

/** What every motion-library item carries in `meta`. */
export const motionLibraryMeta = z
  .object({
    family: effectFamily,
    /** Which group a background belongs to. Backgrounds only. */
    group: backgroundGroup.optional(),
    /** Such as `3d`, `pointer`, `scroll` or `webgl`. */
    tags: z.array(kebabTag()),
    /** What the item shows with reduced motion, as one sentence. */
    reducedMotion: z.string().trim().min(1),
    controls: z.array(effectControl),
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
    const seen = new Set<string>();
    for (const control of meta.controls) {
      if (seen.has(control.prop)) {
        context.addIssue({
          code: "custom",
          path: ["controls"],
          message: `${control.prop} has more than one control.`,
        });
      }
      seen.add(control.prop);
    }
  });
export type MotionLibraryMeta = z.infer<typeof motionLibraryMeta>;

function kebabTag() {
  return z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a lowercase tag such as 3d.");
}

/** The fields that mark an item as part of the motion library. */
const markers = ["family", "reducedMotion", "controls"] as const;

/**
 * True when an item's `meta` marks it as a motion-library item: it has a family, a reduced-motion
 * form or controls. Such an item must carry all of them.
 */
export function isMotionLibraryMeta(meta: Readonly<Record<string, unknown>> | undefined): boolean {
  return meta !== undefined && markers.some((field) => meta[field] !== undefined);
}
