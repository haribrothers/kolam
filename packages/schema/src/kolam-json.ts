import { z } from "zod";
import { aiSettings } from "./ai";
import { primitives, semverVersion } from "./common";

const registryUrlTemplate = z
  .string()
  .refine((value) => value.includes("{name}"), "The URL template needs {name}.");

const registryEntry = z.union([
  registryUrlTemplate,
  z.object({
    url: registryUrlTemplate,
    index: z.string().optional(),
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
          message: "A URL template with {version} needs an index URL.",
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
  radius: z.enum(["none", "sm", "md", "lg", "full"]).default("md"),
  density: z.enum(["compact", "default", "comfortable"]).default("default"),
  iconLibrary: iconLibrary.default("lucide"),
  iconMap: z.record(z.string(), z.string()).optional(),
  customIconPack: z
    .object({ name: z.string(), dir: z.string(), fallback: z.string().optional() })
    .optional(),
  iconStyle: z.string().optional(),
  motion: z
    .object({ reducedMotion: z.enum(["user", "always", "never"]).default("user") })
    .default({ reducedMotion: "user" }),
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
