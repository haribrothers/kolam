import { z } from "zod";

/** Lowercase words joined by single hyphens: `button`, `data-card`, `invoice-01`. */
export const kebabCase = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, digits and single hyphens.");

// Semantic Versioning 2.0.0, from semver.org.
const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export const semverVersion = z.string().regex(SEMVER, "Use a semantic version such as 1.2.0.");

/** A semver range such as `>=1.4` or `^2.0.0`; checked fully by @kolamui/registry. */
export const semverRange = z.string().min(1);

/** Subresource-integrity style hash: `sha256-` followed by the base64 digest. */
export const sha256Integrity = z
  .string()
  .regex(/^sha256-[A-Za-z0-9+/]{43}=$/, "Use a sha256 integrity value (sha256-<base64>).");

export const primitives = z.enum(["base-ui", "radix"]);

/** npm packages per primitive, on top of an item's `packages`. */
export const primitivePackages = z
  .object({ "base-ui": z.array(z.string()).optional(), radix: z.array(z.string()).optional() })
  .strict();
export type Primitives = z.infer<typeof primitives>;

export const itemKind = z.enum([
  "component",
  "block",
  "template",
  "theme",
  "hook",
  "lib",
  "skill",
  "motion-preset",
  "effect",
  "look",
]);
export type ItemKind = z.infer<typeof itemKind>;

/**
 * A component's `data-slot`, such as `button`: the hook an `effect` item finds components by.
 */
export const effectTarget = z
  .string()
  .regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/, "Use a data-slot name such as button.");

/** A browser engine an `effect` item can need: Chrome and Edge, Firefox, Safari. */
export const effectEngine = z.enum(["chromium", "gecko", "webkit"]);
export type EffectEngine = z.infer<typeof effectEngine>;

/** The fields of an `effect` item, shared by the manifest and the built item. */
export const effectFields = {
  /** The `data-slot` hooks the effect finds components by, such as `["button"]`. */
  targets: z.array(effectTarget).min(1).optional(),
  /** What the effect does with reduced motion, as a sentence. Every effect declares one. */
  reducedMotion: z.string().trim().min(1).optional(),
  /** The engines the effect needs, such as `["chromium"]`. Left out, it runs in every engine. */
  engines: z.array(effectEngine).min(1).optional(),
};

/**
 * What a `motion-preset` item plays with reduced motion: `fade`, a fade at `--duration-fast`, or
 * `none`, for a preset that only moves an element already on screen.
 */
export const motionPresetReduced = z.enum(["fade", "none"]);
export type MotionPresetReduced = z.infer<typeof motionPresetReduced>;

/** The presets `@kolamui/motion` has built in. A custom preset can't take one of these names. */
export const builtInMotionPresets = [
  "fade",
  "fade-up",
  "slide-in-right",
  "slide-in",
  "scale-in",
  "pop",
  "blur-in",
  "reveal",
  "flip-in",
  "tilt-in",
  "fade-out",
  "scale-out",
  "slide-out",
  "stagger-list",
  "collapse",
  "flip",
  "shake",
  "wiggle",
  "highlight",
  "pulse-ring",
  "shimmer",
  "trace",
] as const;

/** Release status: `internal` items exist only in staging builds. */
export const itemStatus = z.enum(["internal", "preview", "stable", "deprecated"]);
export type ItemStatus = z.infer<typeof itemStatus>;

/** The alias keys a file can be installed under. */
export const aliasKey = z.enum(["components", "ui", "lib", "hooks", "public"]);
export type AliasKey = z.infer<typeof aliasKey>;

/**
 * Where a template's own route files go: `app`, the project's App Router folder; `pages`,
 * `src/pages` of a Vite app; `routes`, the route objects that are added to `src/routes.tsx`; and
 * `content`, a `content` folder at the top of the project for what people write, such as posts.
 */
export const templateTarget = z.enum(["app", "pages", "routes", "content"]);
export type TemplateTarget = z.infer<typeof templateTarget>;

/** A reference to another item: a bare name in the same registry or `@scope/name`. */
export const itemReference = z
  .string()
  .regex(
    /^(?:@[a-z0-9]+(?:-[a-z0-9]+)*\/)?[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use an item name or @scope/name.",
  );

export const themeModes = z.enum(["light+dark", "light", "dark"]);

export const themeSeed = z.object({
  accent: z.string(),
  neutral: z.string(),
  primary: z.string(),
  radius: z.string(),
  font: z.union([z.string(), z.object({ sans: z.string(), mono: z.string() })]),
});

/** Token values for a theme: `contrast` is a light-mode overlay for `prefers-contrast: more`. */
export const themeTokens = z.object({
  light: z.record(z.string(), z.string()),
  dark: z.record(z.string(), z.string()).optional(),
  contrast: z.record(z.string(), z.string()).optional(),
});
export type ThemeTokens = z.infer<typeof themeTokens>;

/** A CSS custom property name, such as `--button-radius`. */
export const tokenName = z
  .string()
  .regex(/^--[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a token name such as --button-radius.");

/** A look's token values: look-wide and component tokens, by name with their leading `--`. */
export const lookTokenValues = z.record(tokenName, z.string().min(1));
export type LookTokenValues = z.infer<typeof lookTokenValues>;

/** An item's `tokens`: a theme's values per mode, or a look's values. */
export const itemTokens = z.union([themeTokens, lookTokenValues]);

/** True for a theme's tokens (values per mode), false for a look's. */
export function isThemeTokens(value: z.infer<typeof itemTokens>): value is ThemeTokens {
  return typeof (value as { light?: unknown }).light === "object";
}

/** What a look suggests when it is picked; the project's own settings win afterwards. */
export const lookSuggestions = z.object({
  radius: z.enum(["none", "sm", "md", "lg", "full"]).optional(),
  motionScheme: z.enum(["standard", "expressive", "calm", "snappy", "productive"]).optional(),
  effects: z.array(kebabCase).optional(),
});
export type LookSuggestions = z.infer<typeof lookSuggestions>;

/**
 * The fields of a `look` item besides `tokens`: values that differ in dark mode, the tokens reset
 * in high contrast and with reduced transparency, and what the look suggests.
 */
export const lookFields = {
  darkTokens: lookTokenValues.optional(),
  solid: z.array(tokenName).optional(),
  suggests: lookSuggestions.optional(),
};
