import { glob, lstat, readFile } from "node:fs/promises";
import path from "node:path";
import {
  type BuiltFile,
  isMotionLibraryMeta,
  isThemeTokens,
  type ManifestFile,
  type ManifestItem,
  motionLibraryMeta,
  type RegistryIndex,
  type RegistryItem,
  type RegistryManifest,
  registryManifest,
} from "@kolamui/schema";
import semver from "semver";
import { checkEffect } from "./effect";
import { type FieldError, KolamError } from "./errors";
import { integrity } from "./integrity";
import {
  checkMotionPreset,
  type MotionPresetDuration,
  type MotionPresetFile,
} from "./motion-preset";
import { type AnyRawValue, findRawValues } from "./raw-values";

export interface BuildOptions {
  /** The registry project's root folder; every file must resolve inside it. */
  readonly root: string;
  /** Staging builds include `internal` items; public builds leave them out. */
  readonly staging?: boolean;
  /** Every item must set its status explicitly (Kolam's own registries). */
  readonly strictStatus?: boolean;
  /** Bare `uses` names that aren't items of this registry are Kolam's (third-party registries). */
  readonly externalUses?: boolean;
}

export interface BuildResult {
  readonly items: RegistryItem[];
  readonly index: RegistryIndex;
  /** Internal items left out of a public build. */
  readonly skipped: string[];
  /** Problems that don't stop the build, such as a stable item using a preview one. */
  readonly warnings: string[];
}

/** The groups a build reports its checks in. */
export type CheckName = "schema" | "names" | "files" | "secrets" | "aliases" | "status";
export const checkNames: readonly CheckName[] = [
  "schema",
  "names",
  "files",
  "secrets",
  "aliases",
  "status",
];

/** One problem a check found, with the item and source file it belongs to when there is one. */
export interface BuildProblem {
  readonly check: CheckName;
  readonly message: string;
  /** Where in kolam-registry.json, such as `items.0.files`. */
  readonly path?: string;
  readonly item?: string;
}

/** A hard-coded value in an item's source file. */
export type ItemRawValue = AnyRawValue & {
  readonly item: string;
  /** The source path in the registry project, such as `registry/ui/data-card.tsx`. */
  readonly file: string;
};

/** Where a registry's source files come from: a folder on disk or a repository at a commit. */
export interface SourceFiles {
  /** The files a glob matches (relative, with forward slashes); a plain path is returned as is. */
  expand(pattern: string): Promise<string[]>;
  /** Why a file can't be used (outside the project, missing, a symbolic link, too large), if so. */
  problem(file: string): Promise<string | undefined>;
  read(file: string): Promise<Uint8Array>;
}

export interface CheckOptions {
  /** Staging builds include `internal` items; public builds leave them out. */
  readonly staging?: boolean;
  /** Every item must set its status explicitly (Kolam's own registries). */
  readonly strictStatus?: boolean;
  /**
   * Bare `uses` names that aren't items of this registry name Kolam items instead of failing the
   * build; they are listed in `externalUses` for the caller to check.
   */
  readonly externalUses?: boolean;
  /** Check that `@/components/ui/*` and `@/hooks/*` imports name a file or a used item. */
  readonly imports?: boolean;
  /** Build only these items (the others are still read for names and status). */
  readonly only?: readonly string[];
}

export interface CheckResult {
  /** Every item that passed into the build, `internal` ones only in staging builds. */
  readonly items: RegistryItem[];
  readonly index: RegistryIndex;
  readonly skipped: string[];
  readonly problems: BuildProblem[];
  readonly warnings: BuildProblem[];
  readonly rawValues: ItemRawValue[];
  /**
   * Hard-coded durations in `motion-preset` items, by source file. They are warnings, and are
   * left out of `rawValues`, so a caller can name the nearest duration token for each.
   */
  readonly presetDurations: MotionPresetDuration[];
  /** Bare `uses` names that aren't items of this registry. */
  readonly externalUses: { item: string; name: string }[];
  /** Source path of each built file, by item name and built path, for line references. */
  readonly sources: Map<string, Map<string, string>>;
  /** The manifest, once it parsed. */
  readonly manifest?: RegistryManifest;
}

const MAX_ASSET_BYTES = 300 * 1024;
const MAX_ITEM_ASSET_BYTES = 2 * 1024 * 1024;
const ASSET_EXTENSIONS = new Set([".webp", ".jpg", ".jpeg", ".png", ".svg"]);
/** File names that hold secrets: env files and private keys. */
export const SECRET_FILE = /(^|\/)(\.env(\..*)?|.*\.(pem|key|p12|pfx))$/i;
const SECRET_CONTENT = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  /\bnpm_[A-Za-z0-9]{36}\b/,
  /\bsk_live_[A-Za-z0-9]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[abpr]-[A-Za-z0-9-]{10,}\b/,
  /\bkol_[a-z]+_[A-Za-z0-9]{16,}\b/,
];
const SOURCE_FILE = /\.(?:[cm]?[jt]sx?|css)$/;

/** An import of three.js, or a part of it, that isn't types only or a dynamic `import()`. */
const STATIC_THREE =
  /^\s*(?:import|export)\s+(?!type\b)(?:[^"'();]*\bfrom\s+)?["']three(?:\/[^"']*)?["']/m;

/** Item kinds whose source must read border widths, shadows and backdrop filters from tokens. */
const SURFACE_KINDS: readonly string[] = ["component", "block", "template"];

/**
 * Builds a registry from its source manifest: validates the manifest, reads and hashes every
 * file, and refuses anything unsafe to ship. Every problem is collected and reported at once.
 */
export async function buildRegistry(
  manifestInput: unknown,
  options: BuildOptions,
): Promise<BuildResult> {
  const result = await checkRegistry(manifestInput, directoryFiles(options.root), {
    ...(options.staging ? { staging: true } : {}),
    ...(options.strictStatus ? { strictStatus: true } : {}),
    ...(options.externalUses ? { externalUses: true } : {}),
  });
  const schema = result.problems.filter((problem) => problem.check === "schema" && problem.path);
  if (!result.manifest) {
    throw new KolamError("E_VALIDATION", "kolam-registry.json has errors.", {
      fields: toFields(schema),
    });
  }
  if (result.problems.length > 0) {
    throw new KolamError("E_VALIDATION", "The registry has build errors.", {
      fields: toFields(result.problems),
    });
  }
  return {
    items: result.items,
    index: result.index,
    skipped: result.skipped,
    warnings: [
      ...result.warnings.map((warning) => warning.message),
      ...result.presetDurations.map(
        (found) =>
          `${path.posix.basename(found.file)}:${found.line} uses ${found.text}. Use a duration token, such as --duration-base.`,
      ),
    ],
  };
}

function toFields(problems: BuildProblem[]): FieldError[] {
  return problems.map((problem) => ({ path: problem.path ?? "", message: problem.message }));
}

/**
 * Runs the static checks on a manifest and builds what passes. Unlike `buildRegistry` it never
 * throws for a problem in the registry: problems, warnings and raw values come back grouped by
 * check, so a caller can print each one and decide what fails.
 */
export async function checkRegistry(
  manifestInput: unknown,
  source: SourceFiles,
  options: CheckOptions = {},
): Promise<CheckResult> {
  const problems: BuildProblem[] = [];
  const warnings: BuildProblem[] = [];
  const rawValues: ItemRawValue[] = [];
  const presetDurations: MotionPresetDuration[] = [];
  const externalUses: { item: string; name: string }[] = [];
  const sources = new Map<string, Map<string, string>>();
  const empty = (): CheckResult => ({
    items: [],
    index: { name: "registry", items: [] },
    skipped: [],
    problems,
    warnings,
    rawValues,
    presetDurations,
    externalUses,
    sources,
  });

  const parsed = registryManifest.safeParse(manifestInput);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const at = issue.path.join(".");
      const field = issue.path[issue.path.length - 1];
      const inFiles = issue.path.includes("files") || issue.path.includes("variants");
      const check: CheckName = inFiles
        ? "files"
        : issue.path[0] === "items" && (field === "name" || field === "version")
          ? "names"
          : "schema";
      problems.push({ check, path: at, message: `kolam-registry.json ${at}: ${issue.message}` });
    }
    return empty();
  }
  const manifest = parsed.data;
  const names = new Set(manifest.items.map((item) => item.name));
  const statusOf = new Map(manifest.items.map((item) => [item.name, item.status]));
  const items: RegistryItem[] = [];

  for (const [index, item] of manifest.items.entries()) {
    const at = (field: string) => `items.${index}.${field}`;
    const add = (list: BuildProblem[], check: CheckName, field: string, message: string) =>
      list.push({ check, path: at(field), item: item.name, message });
    if (options.strictStatus && !item.status) {
      add(
        problems,
        "status",
        "status",
        `${item.name} has no status. Set internal, preview, stable or deprecated.`,
      );
    }
    // Only an explicit status (or a strict build) sets the version rule.
    if (item.status === "preview" && semver.gte(item.version, "1.0.0")) {
      add(
        problems,
        "status",
        "version",
        `${item.name} is a preview at ${item.version}; a preview item stays below 1.0.0.`,
      );
    }
    if (item.status === "stable" && semver.lt(item.version, "1.0.0")) {
      add(
        problems,
        "status",
        "version",
        `${item.name} is stable at ${item.version}; a stable item is 1.0.0 or higher.`,
      );
    }
    if ((item.status ?? "stable") === "stable") {
      for (const used of item.uses ?? []) {
        const usedStatus = statusOf.get(used);
        if (usedStatus === "internal") {
          add(
            problems,
            "status",
            "uses",
            `${item.name} is stable but uses ${used}, which is internal.`,
          );
        } else if (usedStatus === "preview") {
          add(
            warnings,
            "status",
            "uses",
            `${item.name} is stable but uses ${used}, which is a preview.`,
          );
        }
      }
    }
    if (item.deprecatedBy && !names.has(item.deprecatedBy) && !options.externalUses) {
      add(
        problems,
        "names",
        "deprecatedBy",
        `${item.name} is deprecated by ${item.deprecatedBy}, which isn't an item in this registry.`,
      );
    }
    for (const used of item.uses ?? []) {
      if (used.startsWith("@") || names.has(used)) continue;
      if (options.externalUses) externalUses.push({ item: item.name, name: used });
      else add(problems, "aliases", "uses", `${used} isn't an item in this registry.`);
    }
    const range = item.kolam ?? manifest.kolam;
    if (range && !semver.validRange(range)) {
      add(problems, "schema", "kolam", `${range} isn't a valid version range.`);
    }
    if (item.from) {
      add(
        problems,
        "schema",
        "from",
        `${item.name} takes its tokens from a Studio theme link, which isn't available yet. Put the tokens in the item instead.`,
      );
    }
    for (const primitive of Object.keys(item.primitivePackages ?? {})) {
      if (!item.primitives?.includes(primitive as "base-ui" | "radix")) {
        add(
          problems,
          "schema",
          `primitivePackages.${primitive}`,
          `primitivePackages names ${primitive}, which the item does not list in primitives.`,
        );
      }
    }
    for (const problem of motionLibraryProblems(item))
      add(problems, "schema", problem.at, problem.message);
    if (options.only && !options.only.includes(item.name)) continue;

    const itemSources = new Map<string, string>();
    sources.set(item.name, itemSources);
    const context: ReadContext = { source, item, problems, at, sources: itemSources };
    const files = await readFiles(context, item.files ?? [], at("files"));
    const variants: NonNullable<RegistryItem["variants"]> = {};
    const tagged = files.map((file) => ({ file, key: sourceKey(file) }));
    for (const key of ["radix", "next", "vite"] as const) {
      const variant = item.variants?.[key];
      if (variant) {
        const read = await readFiles(context, variant.files, at(`variants.${key}`), key);
        variants[key] = { files: read };
        tagged.push(...read.map((file) => ({ file, key: sourceKey(file, key) })));
      }
    }
    const allFiles = tagged.map((entry) => entry.file);
    checkAssets(allFiles, problems, item.name, at);
    // Components, blocks and templates read borders, shadows and filters from tokens so a look
    // restyles them. Effects draw their own borders and filters, but their shadows are tokens too;
    // motion presets animate all three.
    if (item.packages?.some((name) => /^three(?:@|$)/.test(name))) {
      for (const { file, key } of tagged) {
        if (file.encoding === "base64" || !STATIC_THREE.test(file.content)) continue;
        add(
          problems,
          "files",
          "files",
          `${itemSources.get(key) ?? file.path} imports three at the top. Load it with import("three") when the scene first comes into view, so pages that don't show it never fetch it.`,
        );
      }
    }
    const surfaces = SURFACE_KINDS.includes(item.kind);
    const shadows = item.kind === "effect";
    for (const { file, key } of tagged) {
      if (file.encoding === "base64" || !SOURCE_FILE.test(file.path)) continue;
      const from = itemSources.get(key) ?? file.path;
      for (const value of findRawValues(file.content, {
        sizes: true,
        surfaces: surfaces || shadows,
      })) {
        if (shadows && (value.kind === "border" || value.kind === "filter")) continue;
        // A preset's durations are reported by its own check, with the nearest token.
        if (item.kind === "motion-preset" && value.kind === "duration") continue;
        rawValues.push({ ...value, item: item.name, file: from });
      }
    }
    if (item.kind === "motion-preset") {
      const source = (extension: string): MotionPresetFile | undefined => {
        const found = tagged.find(({ file }) => file.path === `${item.name}${extension}`);
        return found
          ? { file: itemSources.get(found.key) ?? found.file.path, content: found.file.content }
          : undefined;
      };
      const css = source(".css");
      const module = source(".ts");
      if (!css && !module) {
        add(
          problems,
          "files",
          "files",
          `${item.name} is a motion preset, so its files are ${item.name}.css and ${item.name}.ts.`,
        );
      } else {
        const report = checkMotionPreset({
          name: item.name,
          ...(css ? { css } : {}),
          ...(module ? { module } : {}),
          declared: item.reduced ?? null,
        });
        for (const message of report.errors) {
          add(problems, message.includes("built-in") ? "names" : "schema", "reduced", message);
        }
        presetDurations.push(...report.durations);
      }
    }
    if (item.kind === "look" && item.tokens) {
      // Only tokens the look sets can be reset; shapes never are, so nothing moves.
      const set = { ...item.tokens, ...(item.darkTokens ?? {}) };
      for (const name of item.solid ?? []) {
        if (!(name in set)) {
          add(
            problems,
            "schema",
            "solid",
            `${item.name} lists ${name} as solid but doesn't set it.`,
          );
        } else if (/-(width|radius|press-x|press-y|size)$/.test(name)) {
          add(
            problems,
            "schema",
            "solid",
            `${item.name} lists the shape token ${name} as solid; shapes never reset.`,
          );
        }
      }
    }
    if (item.kind === "effect") {
      const found = tagged.find(({ file }) => file.path === `${item.name}.ts`);
      if (!found) {
        add(
          problems,
          "files",
          "files",
          `${item.name} is an effect, so its files are ${item.name}.ts and, when it draws something, ${item.name}.css.`,
        );
      } else {
        const report = checkEffect({
          name: item.name,
          module: {
            file: itemSources.get(found.key) ?? found.file.path,
            content: found.file.content,
          },
          declared: {
            reducedMotion: item.reducedMotion ?? null,
            targets: item.targets ?? null,
          },
        });
        for (const message of report.errors) {
          add(
            problems,
            "schema",
            message.includes("targets") ? "targets" : "reducedMotion",
            message,
          );
        }
      }
    }
    if (options.imports) checkImports(item, tagged, names, problems, at, itemSources);
    let docs: string | undefined;
    if (item.docs) {
      const problem = await source.problem(item.docs);
      if (problem) add(problems, "files", "docs", problem);
      else docs = Buffer.from(await source.read(item.docs)).toString("utf8");
    }
    items.push(toBuiltItem(item, range, files, variants, docs));
  }

  const shipped = items.filter((item) => options.staging || item.status !== "internal");
  const skipped = items.filter((item) => !shipped.includes(item)).map((item) => item.name);
  return {
    items: shipped,
    index: toIndex(manifest, shipped),
    skipped,
    problems,
    warnings,
    rawValues,
    presetDurations,
    externalUses,
    sources,
    manifest,
  };
}

/** The fields every motion-library item carries in `meta`. */
const motionLibraryFields = ["family", "tags", "reducedMotion", "controls", "presets"] as const;

/**
 * Problems with a motion-library item's `meta`: one with a family, a reduced-motion form, controls
 * or presets must carry all of them, and its controls and presets must be well formed, with
 * colours that are theme token names only.
 */
export function motionLibraryProblems(
  item: Pick<ManifestItem, "name" | "meta">,
): { at: string; message: string }[] {
  if (!isMotionLibraryMeta(item.meta)) return [];
  const meta = item.meta ?? {};
  // An item whose playground has nothing to adjust, such as a component effect, needs no presets.
  const noControls = Array.isArray(meta.controls) && meta.controls.length === 0;
  const missing = motionLibraryFields.filter(
    (field) => meta[field] === undefined && !(field === "presets" && noControls),
  );
  if (missing.length > 0) {
    return [
      {
        at: "meta",
        message: `${item.name} is a motion-library item but has no ${missing.map((field) => `meta.${field}`).join(", ")}. Add its family, tags, reduced-motion form, controls and presets.`,
      },
    ];
  }
  const parsed = motionLibraryMeta.safeParse(meta);
  if (parsed.success) return [];
  return parsed.error.issues.map((issue) => {
    const at = ["meta", ...issue.path].join(".");
    return { at, message: `${item.name} ${at}: ${issue.message}` };
  });
}

function toBuiltItem(
  item: ManifestItem,
  range: string | undefined,
  files: BuiltFile[],
  variants: NonNullable<RegistryItem["variants"]>,
  docs: string | undefined,
): RegistryItem {
  const built: RegistryItem = {
    name: item.name,
    kind: item.kind,
    version: item.version,
    title: item.title,
    status: item.status ?? "stable",
    files,
  };
  if (range) built.kolam = range;
  if (item.summary) built.summary = item.summary;
  if (item.deprecatedBy) built.deprecatedBy = item.deprecatedBy;
  if (item.primitives) built.primitives = item.primitives;
  if (item.packages) built.packages = item.packages;
  if (item.primitivePackages) built.primitivePackages = item.primitivePackages;
  if (item.uses) built.uses = item.uses;
  if (Object.keys(variants).length > 0) built.variants = variants;
  if (item.tokens) built.tokens = item.tokens;
  if (item.modes) built.modes = item.modes;
  if (item.seed) built.seed = item.seed;
  if (item.reduced) built.reduced = item.reduced;
  if (item.targets) built.targets = item.targets;
  if (item.reducedMotion) built.reducedMotion = item.reducedMotion;
  if (item.engines) built.engines = item.engines;
  if (item.darkTokens) built.darkTokens = item.darkTokens;
  if (item.solid) built.solid = item.solid;
  if (item.suggests) built.suggests = item.suggests;
  if (docs !== undefined) built.docs = docs;
  if (item.meta) built.meta = item.meta;
  if (item.builder) built.builder = item.builder;
  return built;
}

function toIndex(manifest: RegistryManifest, items: RegistryItem[]): RegistryIndex {
  return {
    name: manifest.name,
    ...(manifest.homepage ? { homepage: manifest.homepage } : {}),
    items: items.map((item) => ({
      name: item.name,
      kind: item.kind,
      version: item.version,
      title: item.title,
      status: item.status,
      ...(item.deprecatedBy ? { deprecatedBy: item.deprecatedBy } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
      ...(item.pro ? { pro: item.pro } : {}),
      ...(item.primitives ? { primitives: item.primitives } : {}),
      ...(item.meta ? { meta: item.meta } : {}),
    })),
  };
}

/** How many tokens a theme item sets, counting each name once across its modes. */
export function themeTokenCount(item: Pick<RegistryItem, "tokens">): number {
  const tokens = item.tokens;
  if (!tokens) return 0;
  if (!isThemeTokens(tokens)) return Object.keys(tokens).length;
  return new Set([
    ...Object.keys(tokens.light),
    ...Object.keys(tokens.dark ?? {}),
    ...Object.keys(tokens.contrast ?? {}),
  ]).size;
}

/** The folder a file installs into, from its item's kind and where it sits in the source. */
export function defaultTarget(kind: ManifestItem["kind"], sourcePath: string): string {
  const normalized = sourcePath.split(path.sep).join("/");
  if (/(^|\/)registry\/hooks\//.test(normalized)) return "hooks";
  if (/(^|\/)registry\/lib\//.test(normalized)) return "lib";
  switch (kind) {
    case "component":
      return "ui";
    case "hook":
      return "hooks";
    case "lib":
    // A preset's two files go to the motion folder inside lib, and an effect's to the effects one.
    case "motion-preset":
    case "effect":
      return "lib";
    default:
      return "components";
  }
}

interface ReadContext {
  source: SourceFiles;
  item: ManifestItem;
  problems: BuildProblem[];
  at: (field: string) => string;
  sources: Map<string, string>;
}

const isGlob = (pattern: string) => /[*?[\]{}]/.test(pattern);

/**
 * The key `CheckResult.sources` files are listed under: `<target>/<path>`, with the variant first
 * for variant files (`radix:ui/button.tsx`).
 */
export function sourceKey(file: Pick<BuiltFile, "target" | "path">, variant?: string): string {
  return `${variant ? `${variant}:` : ""}${file.target}/${file.path}`;
}

async function readFiles(
  context: ReadContext,
  entries: ManifestFile[],
  at: string,
  variant?: string,
): Promise<BuiltFile[]> {
  const { source, item, problems } = context;
  const fail = (check: CheckName, message: string) =>
    problems.push({ check, path: at, item: item.name, message });
  const files: BuiltFile[] = [];
  for (const entry of entries) {
    const spec = typeof entry === "string" ? { path: entry } : entry;
    const pattern = spec.path.replace(/\\/g, "/");
    const matches = await source.expand(pattern);
    if (matches.length === 0) {
      fail("files", `${spec.path} doesn't match any file.`);
      continue;
    }
    const fixed = pattern.split("/").findIndex((segment) => isGlob(segment));
    const base = fixed === -1 ? "" : pattern.split("/").slice(0, fixed).join("/");
    for (const match of matches) {
      const problem = await source.problem(match);
      if (problem) {
        fail("files", problem);
        continue;
      }
      if (SECRET_FILE.test(match)) {
        fail("secrets", `${match} looks like a secret file.`);
        continue;
      }
      const extension = path.posix.extname(match).toLowerCase();
      const encoding =
        "encoding" in spec && spec.encoding
          ? spec.encoding
          : ASSET_EXTENSIONS.has(extension) && extension !== ".svg"
            ? "base64"
            : "utf8";
      const bytes = Buffer.from(await source.read(match));
      const content = encoding === "base64" ? bytes.toString("base64") : bytes.toString("utf8");
      if (encoding === "utf8" && SECRET_CONTENT.some((secret) => secret.test(content))) {
        fail("secrets", `${match} contains what looks like a secret.`);
        continue;
      }
      const relative = !isGlob(pattern)
        ? path.posix.basename(match)
        : base
          ? path.posix.relative(base, match)
          : match;
      const file: BuiltFile = {
        path: relative,
        target: ("target" in spec && spec.target) || defaultTarget(item.kind, match),
        content,
        sha256: integrity(bytes),
      };
      if (encoding === "base64") file.encoding = "base64";
      context.sources.set(sourceKey(file, variant), match);
      files.push(file);
    }
  }
  return files;
}

/** True when a file's text looks like it holds a secret (keys and access tokens). */
export function containsSecret(content: string): boolean {
  return SECRET_CONTENT.some((secret) => secret.test(content));
}

/**
 * `@/components/ui/<name>` and `@/hooks/<name>` imports must name a file of the item itself, an
 * item it uses, or a file of an item it uses from this registry.
 */
function checkImports(
  item: ManifestItem,
  tagged: { file: BuiltFile; key: string }[],
  names: Set<string>,
  problems: BuildProblem[],
  at: (field: string) => string,
  sources: Map<string, string>,
): void {
  const own = new Set(
    tagged.map(({ file }) => `${file.target}/${file.path.replace(/\.[^.]+$/, "")}`),
  );
  const used = new Set((item.uses ?? []).map((use) => use.replace(/^@[^/]+\//, "")));
  for (const { file, key } of tagged) {
    if (file.encoding === "base64" || !SOURCE_FILE.test(file.path)) continue;
    const lines = file.content.split("\n");
    lines.forEach((line, index) => {
      for (const match of line.matchAll(/["']@\/(components\/ui|hooks)\/([\w./-]+)["']/g)) {
        const folder = match[1] === "hooks" ? "hooks" : "ui";
        const target = (match[2] as string).replace(/\.[^./]+$/, "");
        const name = target.split("/")[0] as string;
        if (own.has(`${folder}/${target}`) || used.has(name)) continue;
        const from = sources.get(key) ?? file.path;
        const hint = names.has(name) || folder === "ui" ? ` Add ${name} to uses.` : "";
        problems.push({
          check: "aliases",
          path: at("files"),
          item: item.name,
          message: `${path.posix.basename(from)}:${index + 1} imports @/${match[1]}/${match[2]}, which isn't a file of ${item.name} or an item it uses.${hint}`,
        });
      }
    });
  }
}

/** The files of a registry project folder; nothing outside it, and no symbolic links. */
export function directoryFiles(rootInput: string): SourceFiles {
  const root = path.resolve(rootInput);
  return {
    async expand(pattern) {
      if (!isGlob(pattern)) return [pattern];
      const results: string[] = [];
      for await (const match of glob(pattern, { cwd: root, withFileTypes: false })) {
        const file = String(match).split(path.sep).join("/");
        const stat = await lstat(path.join(root, file)).catch(() => undefined);
        if (!stat?.isFile() && !stat?.isSymbolicLink()) continue;
        results.push(file);
      }
      return results.sort((a, b) => a.localeCompare(b));
    },
    problem: (file) => checkInsideRoot(root, file),
    read: (file) => readFile(path.join(root, file)),
  };
}

/** Files must resolve inside the project without following symbolic links. */
async function checkInsideRoot(root: string, source: string): Promise<string | undefined> {
  const absolute = path.resolve(root, source);
  const relative = path.relative(root, absolute);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    return `${source} is outside the registry project.`;
  }
  let current = root;
  for (const segment of relative.split(path.sep)) {
    current = path.join(current, segment);
    const stat = await lstat(current).catch(() => undefined);
    if (!stat) return `${source} doesn't exist.`;
    if (stat.isSymbolicLink()) return `${source} goes through a symbolic link.`;
  }
  return undefined;
}

function checkAssets(
  files: BuiltFile[],
  problems: BuildProblem[],
  item: string,
  at: (f: string) => string,
): void {
  let total = 0;
  const fail = (message: string) =>
    problems.push({ check: "files", path: at("files"), item, message });
  for (const file of files) {
    if (file.encoding !== "base64") continue;
    const extension = path.extname(file.path).toLowerCase();
    const size = Buffer.from(file.content, "base64").byteLength;
    total += size;
    if (!ASSET_EXTENSIONS.has(extension)) fail(`${file.path}: use webp, jpg, png or svg.`);
    if (size > MAX_ASSET_BYTES) fail(`${file.path} is larger than 300 KB.`);
  }
  if (total > MAX_ITEM_ASSET_BYTES) fail("The item's assets are larger than 2 MB.");
}
