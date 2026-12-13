import { z } from "zod";
import { aiSettings } from "./ai";
import { primitives, semverVersion, themeSeed } from "./common";

/** True for https URLs, and for plain http only on this machine (localhost). */
export function isSecureRegistryUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.replace(/\{(?:name|version)\}/g, "x"));
  } catch {
    return false;
  }
  if (url.protocol === "https:") return true;
  return (
    url.protocol === "http:" &&
    (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "[::1]")
  );
}

/** The motion schemes `kolam theme set motion=<scheme>` and `kolam init --motion` accept. */
export const motionScheme = z.enum(["standard", "expressive", "calm", "snappy", "productive"]);

/** The built-in looks `kolam theme set look=<id>` and `kolam init --look` accept. */
export const builtInLookId = z.enum(["flat", "glass", "brutal", "material", "enterprise"]);

/** A look: a built-in one, an installed look item (`name` or `@scope/name`), or `custom`. */
export const lookId = z
  .string()
  .regex(
    /^(?:@[a-z0-9]+(?:-[a-z0-9]+)*\/)?[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "Use a built-in look (flat, glass, brutal, material, enterprise) or an installed look item.",
  );

const httpsOnly = "Use an https URL (http is allowed only for localhost).";

const registryUrlTemplate = z
  .string()
  .refine((value) => value.includes("{name}"), "The URL template needs {name}.")
  .refine(isSecureRegistryUrl, httpsOnly);

const registryEntry = z.union([
  registryUrlTemplate,
  z.object({
    url: registryUrlTemplate,
    index: z.string().refine(isSecureRegistryUrl, httpsOnly).optional(),
    headers: z.record(z.string(), z.string()).optional(),
  }),
]);

/** Registries by scope. A template with `{version}` needs an explicit `index` URL. */
export const registries = z
  .record(z.string().regex(/^@[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use @scope as the key."), registryEntry)
  .superRefine((value, ctx) => {
    for (const [scope, entry] of Object.entries(value)) {
      const url = typeof entry === "string" ? entry : entry.url;
      const index = typeof entry === "string" ? undefined : entry.index;
      if (url.includes("{version}") && !index) {
        ctx.addIssue({
          code: "custom",
          path: [scope],
          message: `Add an index URL to registries.${scope}.`,
        });
      }
    }
  });

export const themeId = z
  .string()
  .regex(
    /^(?:[a-z0-9]+(?:-[a-z0-9]+)*|studio:[A-Za-z0-9_-]+|local:[a-z0-9]+(?:-[a-z0-9]+)*)$/,
    "Use a built-in theme id, studio:<themeId> or local:<name>.",
  );

export const iconLibrary = z.enum([
  "lucide",
  "phosphor",
  "tabler",
  "heroicons",
  "remix",
  "hugeicons",
  "custom",
]);

/** `kolam.json`: the project's Kolam settings. Only `tailwind.css` is required. */
export const kolamJson = z.object({
  $schema: z.string().optional(),
  kolam: semverVersion.optional(),
  style: z.enum(["flat", "inset"]).default("flat"),
  primitives: primitives.default("base-ui"),
  rsc: z.boolean().optional(),
  tailwind: z.object({
    css: z.string().min(1),
    prefix: z.string().default(""),
  }),
  theme: themeId.default("kolam"),
  /** The seed of a theme set with `kolam theme set` (`theme` is then `local:custom`). */
  themeSeed: themeSeed
    .extend({
      accent: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a six-digit hex colour, such as #2F6FB0."),
      neutral: z.enum(["stone", "zinc", "slate", "tinted"]),
      primary: z.enum(["neutral", "accent"]),
      font: z.object({ heading: z.string().optional(), sans: z.string(), mono: z.string() }),
      /** The Noto Devanagari and Tamil fallbacks in the heading and body stacks; on by default. */
      indic: z.enum(["on", "off"]).optional(),
    })
    .optional(),
  /**
   * The look: how surfaces are drawn (borders, depth, blur, field style, press feedback). A
   * built-in look, an installed look item, or `custom` for a Studio theme's edited look.
   */
  look: lookId.default("flat"),
  radius: z.enum(["none", "sm", "md", "lg", "full"]).default("md"),
  density: z.enum(["compact", "default", "comfortable"]).default("default"),
  iconLibrary: iconLibrary.default("lucide"),
  iconMap: z.record(z.string(), z.string()).optional(),
  customIconPack: z
    .object({
      name: z
        .string()
        .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a kebab-case pack name, such as brand."),
      dir: z.string().min(1),
      fallback: iconLibrary.exclude(["custom"]).optional(),
    })
    .optional(),
  iconStyle: z.string().optional(),
  /**
   * The project's own illustration packs, written by `kolam illustrations add-pack`: each turns a
   * folder of SVGs into drawings named `<name>/<file>`. `keepColours` keeps the colours as drawn
   * instead of mapping them to the theme's foreground, accent and faint-foreground.
   */
  illustrationPacks: z
    .array(
      z.object({
        name: z
          .string()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use a kebab-case pack name, such as brand."),
        dir: z.string().min(1),
        keepColours: z.boolean().default(false),
      }),
    )
    .optional(),
  motion: z
    .object({
      reducedMotion: z.enum(["user", "always", "never"]).default("user"),
      /** Sets the duration, easing and spring tokens of the theme block together. */
      scheme: motionScheme.default("standard"),
    })
    .default({ reducedMotion: "user", scheme: "standard" }),
  aliases: z
    .object({
      components: z.string().default("@/components"),
      ui: z.string().default("@/components/ui"),
      lib: z.string().default("@/lib"),
      hooks: z.string().default("@/hooks"),
      public: z.string().default("public"),
    })
    .default({
      components: "@/components",
      ui: "@/components/ui",
      lib: "@/lib",
      hooks: "@/hooks",
      public: "public",
    }),
  registries: registries.default({}),
  ai: aiSettings.optional(),
  mcp: z
    .object({ allowRemoteSources: z.boolean().default(false) })
    .default({ allowRemoteSources: false }),
  allowPreview: z.boolean().default(true),
  reportThemeUsage: z.boolean().default(false),
});

export type KolamJsonInput = z.input<typeof kolamJson>;
export type KolamJson = z.output<typeof kolamJson>;
