import { glob, lstat, readFile } from "node:fs/promises";
import path from "node:path";
import {
  type BuiltFile,
  type ManifestFile,
  type ManifestItem,
  type RegistryIndex,
  type RegistryItem,
  type RegistryManifest,
  registryManifest,
} from "@kolamui/schema";
import semver from "semver";
import { type FieldError, KolamError } from "./errors";
import { integrity } from "./integrity";

export interface BuildOptions {
  /** The registry project's root folder; every file must resolve inside it. */
  readonly root: string;
  /** Staging builds include `internal` items; public builds leave them out. */
  readonly staging?: boolean;
  /** Every item must set its status explicitly (Kolam's own registries). */
  readonly strictStatus?: boolean;
}

export interface BuildResult {
  readonly items: RegistryItem[];
  readonly index: RegistryIndex;
  /** Internal items left out of a public build. */
  readonly skipped: string[];
  /** Problems that don't stop the build, such as a stable item using a preview one. */
  readonly warnings: string[];
}

const MAX_ASSET_BYTES = 300 * 1024;
const MAX_ITEM_ASSET_BYTES = 2 * 1024 * 1024;
const ASSET_EXTENSIONS = new Set([".webp", ".jpg", ".jpeg", ".png", ".svg"]);
const SECRET_FILE = /(^|\/)(\.env(\..*)?|.*\.(pem|key|p12|pfx))$/i;
const SECRET_CONTENT = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/,
  /\bnpm_[A-Za-z0-9]{36}\b/,
  /\bsk_live_[A-Za-z0-9]{16,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[abpr]-[A-Za-z0-9-]{10,}\b/,
];

/**
 * Builds a registry from its source manifest: validates the manifest, reads and hashes every
 * file, and refuses anything unsafe to ship. Every problem is collected and reported at once.
 */
export async function buildRegistry(
  manifestInput: unknown,
  options: BuildOptions,
): Promise<BuildResult> {
  const parsed = registryManifest.safeParse(manifestInput);
  if (!parsed.success) {
    throw new KolamError("E_VALIDATION", "kolam-registry.json has errors.", {
      fields: parsed.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }
  const manifest = parsed.data;
  const problems: FieldError[] = [];
  const names = new Set(manifest.items.map((item) => item.name));
  const root = path.resolve(options.root);

  const items: RegistryItem[] = [];
  const warnings: string[] = [];
  const statusOf = new Map(manifest.items.map((item) => [item.name, item.status]));
  for (const [index, item] of manifest.items.entries()) {
    const at = (field: string) => `items.${index}.${field}`;
    if (options.strictStatus && !item.status) {
      problems.push({
        path: at("status"),
        message: `${item.name} has no status. Set internal, preview, stable or deprecated.`,
      });
    }
    if (item.status === "preview" && semver.gte(item.version, "1.0.0")) {
      problems.push({
        path: at("version"),
        message: `${item.name} is a preview at ${item.version}; a preview item stays below 1.0.0.`,
      });
    }
    if (item.status === "stable" && semver.lt(item.version, "1.0.0")) {
      problems.push({
        path: at("version"),
        message: `${item.name} is stable at ${item.version}; a stable item is 1.0.0 or higher.`,
      });
    }
    if ((item.status ?? "stable") === "stable") {
      for (const used of item.uses ?? []) {
        const usedStatus = statusOf.get(used);
        if (usedStatus === "internal") {
          problems.push({
            path: at("uses"),
            message: `${item.name} is stable but uses ${used}, which is internal.`,
          });
        } else if (usedStatus === "preview") {
          warnings.push(`${item.name} is stable but uses ${used}, which is a preview.`);
        }
      }
    }
    for (const used of item.uses ?? []) {
      if (!used.startsWith("@") && !names.has(used)) {
        problems.push({ path: at("uses"), message: `${used} isn't an item in this registry.` });
      }
    }
    const range = item.kolam ?? manifest.kolam;
    if (range && !semver.validRange(range)) {
      problems.push({ path: at("kolam"), message: `${range} isn't a valid version range.` });
    }
    const files = await readFiles(root, item, item.files ?? [], problems, at("files"));
    const variants: NonNullable<RegistryItem["variants"]> = {};
    for (const key of ["radix", "next", "vite"] as const) {
      const variant = item.variants?.[key];
      if (variant) {
        variants[key] = {
          files: await readFiles(root, item, variant.files, problems, at(`variants.${key}`)),
        };
      }
    }
    // An item that lists radix without radix files ships one file that works with both.
    for (const primitive of Object.keys(item.primitivePackages ?? {})) {
      if (!item.primitives?.includes(primitive as "base-ui" | "radix")) {
        problems.push({
          path: at(`primitivePackages.${primitive}`),
          message: `primitivePackages names ${primitive}, which the item does not list in primitives.`,
        });
      }
    }
    checkAssets([...files, ...Object.values(variants).flatMap((v) => v.files)], problems, at);
    items.push(toBuiltItem(item, range, files, variants));
  }

  if (problems.length > 0) {
    throw new KolamError("E_VALIDATION", "The registry has build errors.", { fields: problems });
  }
  const shipped = items.filter((item) => options.staging || item.status !== "internal");
  const skipped = items.filter((item) => !shipped.includes(item)).map((item) => item.name);
  return { items: shipped, index: toIndex(manifest, shipped), skipped, warnings };
}

function toBuiltItem(
  item: ManifestItem,
  range: string | undefined,
  files: BuiltFile[],
  variants: NonNullable<RegistryItem["variants"]>,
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
      ...(item.summary ? { summary: item.summary } : {}),
      ...(item.pro ? { pro: item.pro } : {}),
      ...(item.primitives ? { primitives: item.primitives } : {}),
      ...(item.meta ? { meta: item.meta } : {}),
    })),
  };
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
      return "lib";
    default:
      return "components";
  }
}

async function readFiles(
  root: string,
  item: ManifestItem,
  entries: ManifestFile[],
  problems: FieldError[],
  at: string,
): Promise<BuiltFile[]> {
  const files: BuiltFile[] = [];
  for (const entry of entries) {
    const spec = typeof entry === "string" ? { path: entry } : entry;
    const matches = await expand(root, spec.path);
    if (matches.length === 0) {
      problems.push({ path: at, message: `${spec.path} doesn't match any file.` });
      continue;
    }
    for (const match of matches) {
      const problem = await checkInsideRoot(root, match.source);
      if (problem) {
        problems.push({ path: at, message: problem });
        continue;
      }
      if (SECRET_FILE.test(match.source)) {
        problems.push({ path: at, message: `${match.source} looks like a secret file.` });
        continue;
      }
      const encoding =
        "encoding" in spec && spec.encoding
          ? spec.encoding
          : ASSET_EXTENSIONS.has(path.extname(match.source).toLowerCase()) &&
              path.extname(match.source).toLowerCase() !== ".svg"
            ? "base64"
            : "utf8";
      const bytes = await readFile(path.join(root, match.source));
      const content = encoding === "base64" ? bytes.toString("base64") : bytes.toString("utf8");
      if (encoding === "utf8" && SECRET_CONTENT.some((pattern) => pattern.test(content))) {
        problems.push({ path: at, message: `${match.source} contains what looks like a secret.` });
        continue;
      }
      const file: BuiltFile = {
        path: match.relative,
        target: ("target" in spec && spec.target) || defaultTarget(item.kind, match.source),
        content,
        sha256: integrity(bytes),
      };
      if (encoding === "base64") file.encoding = "base64";
      files.push(file);
    }
  }
  return files;
}

/** Expands a path or glob. A file's install path is relative to the glob's fixed prefix. */
async function expand(
  root: string,
  pattern: string,
): Promise<{ source: string; relative: string }[]> {
  const normalized = pattern.replace(/\\/g, "/");
  if (!/[*?[\]{}]/.test(normalized)) {
    return [{ source: normalized, relative: path.posix.basename(normalized) }];
  }
  const fixed = normalized.split("/").findIndex((segment) => /[*?[\]{}]/.test(segment));
  const base = normalized.split("/").slice(0, fixed).join("/");
  const results: { source: string; relative: string }[] = [];
  for await (const match of glob(normalized, { cwd: root, withFileTypes: false })) {
    const source = String(match).split(path.sep).join("/");
    const stat = await lstat(path.join(root, source)).catch(() => undefined);
    if (!stat?.isFile() && !stat?.isSymbolicLink()) continue;
    results.push({ source, relative: base ? path.posix.relative(base, source) : source });
  }
  return results.sort((a, b) => a.source.localeCompare(b.source));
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

function checkAssets(files: BuiltFile[], problems: FieldError[], at: (f: string) => string): void {
  let total = 0;
  for (const file of files) {
    if (file.encoding !== "base64") continue;
    const extension = path.extname(file.path).toLowerCase();
    const size = Buffer.from(file.content, "base64").byteLength;
    total += size;
    if (!ASSET_EXTENSIONS.has(extension)) {
      problems.push({ path: at("files"), message: `${file.path}: use webp, jpg, png or svg.` });
    }
    if (size > MAX_ASSET_BYTES) {
      problems.push({ path: at("files"), message: `${file.path} is larger than 300 KB.` });
    }
  }
  if (total > MAX_ITEM_ASSET_BYTES) {
    problems.push({ path: at("files"), message: "The item's assets are larger than 2 MB." });
  }
}
