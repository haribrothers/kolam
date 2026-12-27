import { z } from "zod";
import {
  aliasKey,
  effectFields,
  isThemeTokens,
  itemKind,
  itemReference,
  itemStatus,
  itemTokens,
  kebabCase,
  lookFields,
  motionPresetReduced,
  primitivePackages,
  primitives,
  semverRange,
  semverVersion,
  templateTarget,
  themeModes,
  themeSeed,
} from "./common";

/** A source file of an item: a glob, or a path with an explicit target. */
export const manifestFile = z.union([
  z.string().min(1),
  z.object({
    path: z.string().min(1),
    /** An alias key, or in a template's variants the framework's own folders. */
    target: z.enum([...aliasKey.options, ...templateTarget.options]).optional(),
    encoding: z.enum(["utf8", "base64"]).optional(),
  }),
]);
export type ManifestFile = z.infer<typeof manifestFile>;

const manifestVariant = z.object({ files: z.array(manifestFile) });

export const manifestItem = z
  .object({
    name: kebabCase.refine((name) => name !== "index", "The name index is reserved."),
    kind: itemKind,
    version: semverVersion,
    status: itemStatus.optional(),
    deprecatedBy: kebabCase.optional(),
    title: z.string().min(1),
    summary: z.string().optional(),
    kolam: semverRange.optional(),
    primitives: z.array(primitives).optional(),
    packages: z.array(z.string()).optional(),
    /** npm packages only one primitive needs; the CLI installs the entry for the project's. */
    primitivePackages: primitivePackages.optional(),
    uses: z.array(itemReference).optional(),
    files: z.array(manifestFile).optional(),
    variants: z
      .object({
        radix: manifestVariant.optional(),
        next: manifestVariant.optional(),
        vite: manifestVariant.optional(),
      })
      .optional(),
    from: z.url().optional(),
    tokens: itemTokens.optional(),
    modes: themeModes.optional(),
    seed: themeSeed.optional(),
    /**
     * For `motion-preset` items: the form the preset plays with reduced motion. Every preset
     * needs one; the build and `kolam check` refuse a preset without it.
     */
    reduced: motionPresetReduced.optional(),
    /**
     * For `effect` items: the `data-slot` hooks it uses, its reduced-motion form and the engines
     * it needs. Every effect needs `targets` and `reducedMotion`; the build and `kolam check`
     * refuse an effect without them.
     */
    ...effectFields,
    /** For `look` items: dark values, the solid list and what the look suggests. */
    ...lookFields,
    docs: z.string().optional(),
    meta: z.record(z.string(), z.unknown()).optional(),
    builder: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((item, ctx) => {
    if (item.kind !== "theme" && item.kind !== "look" && !item.files) {
      ctx.addIssue({ code: "custom", path: ["files"], message: "List the item's files." });
    }
    if (item.kind === "look" && (!item.tokens || isThemeTokens(item.tokens))) {
      ctx.addIssue({
        code: "custom",
        path: ["tokens"],
        message: 'A look needs tokens, such as { "--button-radius": "var(--radius-pill)" }.',
      });
    }
    if (item.kind === "theme" && !item.from && !item.tokens) {
      ctx.addIssue({
        code: "custom",
        path: ["tokens"],
        message: "A theme needs tokens or a from URL.",
      });
    }
    const { next, vite } = item.variants ?? {};
    if (item.kind === "template" && !next && !vite) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "A template lists its route files in variants.next, variants.vite or both.",
      });
    }
    if (item.kind !== "template" && (next || vite)) {
      ctx.addIssue({
        code: "custom",
        path: ["variants"],
        message: "Only templates have next and vite variants.",
      });
    }
    if (item.primitives && item.kind !== "component") {
      ctx.addIssue({
        code: "custom",
        path: ["primitives"],
        message: "Only components list primitives.",
      });
    }
  });
export type ManifestItem = z.infer<typeof manifestItem>;

/** `kolam-registry.json`: a registry's source manifest. */
export const registryManifest = z
  .object({
    $schema: z.string().optional(),
    name: kebabCase,
    homepage: z.url().optional(),
    kolam: semverRange.optional(),
    items: z.array(manifestItem),
  })
  .superRefine((manifest, ctx) => {
    const seen = new Set<string>();
    manifest.items.forEach((item, index) => {
      if (seen.has(item.name)) {
        ctx.addIssue({
          code: "custom",
          path: ["items", index, "name"],
          message: `The name ${item.name} is used by more than one item.`,
        });
      }
      seen.add(item.name);
    });
  });
export type RegistryManifest = z.infer<typeof registryManifest>;
