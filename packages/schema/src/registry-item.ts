import { z } from "zod";
import {
  effectFields,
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
  sha256Integrity,
  themeModes,
  themeSeed,
} from "./common";

/** One file of a built item. `path` is relative to the folder `target` names. */
export const builtFile = z.object({
  path: z.string().min(1),
  target: z.string().min(1),
  content: z.string(),
  sha256: sha256Integrity,
  encoding: z.enum(["utf8", "base64"]).optional(),
});
export type BuiltFile = z.infer<typeof builtFile>;

const variantFiles = z.object({ files: z.array(builtFile) });

/** A built registry item, as served at `/r/<name>.json` and `/r/<name>/<version>.json`. */
export const registryItem = z.object({
  $schema: z.string().optional(),
  name: kebabCase,
  kind: itemKind,
  version: semverVersion,
  kolam: semverRange.optional(),
  title: z.string().min(1),
  summary: z.string().optional(),
  pro: z.boolean().optional(),
  status: itemStatus.default("stable"),
  deprecatedBy: kebabCase.optional(),
  primitives: z.array(primitives).optional(),
  packages: z.array(z.string()).optional(),
  /** npm packages only one primitive needs; the CLI installs the entry for the project's. */
  primitivePackages: primitivePackages.optional(),
  uses: z.array(itemReference).optional(),
  files: z.array(builtFile),
  variants: z
    .object({
      radix: variantFiles.optional(),
      next: variantFiles.optional(),
      vite: variantFiles.optional(),
    })
    .optional(),
  tokens: itemTokens.optional(),
  modes: themeModes.optional(),
  seed: themeSeed.optional(),
  /** For `motion-preset` items: the form the preset plays with reduced motion. */
  reduced: motionPresetReduced.optional(),
  /** For `effect` items: its `data-slot` hooks, reduced-motion form and engines. */
  ...effectFields,
  /** For `look` items: dark values, the solid list and what the look suggests. */
  ...lookFields,
  docs: z.string().optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
  builder: z.record(z.string(), z.unknown()).optional(),
});
export type RegistryItemInput = z.input<typeof registryItem>;
export type RegistryItem = z.output<typeof registryItem>;

/** An entry of `/r/index.json`. Pro items appear as metadata only. */
export const registryIndexEntry = z.object({
  name: kebabCase,
  kind: itemKind,
  version: semverVersion,
  title: z.string(),
  summary: z.string().optional(),
  status: itemStatus,
  deprecatedBy: kebabCase.optional(),
  pro: z.boolean().optional(),
  primitives: z.array(primitives).optional(),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export const registryIndex = z.object({
  name: kebabCase,
  homepage: z.url().optional(),
  items: z.array(registryIndexEntry),
});
export type RegistryIndexEntry = z.infer<typeof registryIndexEntry>;
export type RegistryIndex = z.infer<typeof registryIndex>;
