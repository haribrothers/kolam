import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  type BuiltInIconPackId,
  iconAlternatives,
  iconNames,
  iconPackInfo,
} from "@kolamui/icons/data";
import { aliasToDirectory, integrity, KolamError, readTsconfigPaths } from "@kolamui/registry";
import type { KolamJson } from "@kolamui/schema";
import type { Context } from "../context";
import { iconNamesInProject } from "../icons/scan";
import {
  applyIconSettings,
  builtInPacks,
  fallbackPack,
  iconPackPackages,
  isIconFile,
  packHas,
  packLabel,
} from "../icons/settings";
import {
  cleanSvg,
  componentName,
  gridProblem,
  iconComponentSource,
  iconNameFromFile,
  packIndexSource,
  parseSvg,
} from "../icons/svg";
import { createBackup } from "../project/backup";
import { configFile, parseConfig, readLock, requireConfig, writeLock } from "../project/config";
import { detectProject } from "../project/detect";
import { addCommand, installPackages } from "../project/package-manager";

const kolamNames: ReadonlySet<string> = new Set(iconNames);

function unknownPack(given: string): KolamError {
  const valid = builtInPacks.join(", ");
  const message = `There's no icon pack called "${given}". Use one of: ${valid}. For your own SVGs, run kolam icons add-pack <dir> --name <name>.`;
  return new KolamError("E_VALIDATION", message, { fields: [{ path: "pack", message }] });
}

/** The packages in package.json, dependencies and devDependencies. */
async function installedPackages(cwd: string): Promise<Set<string>> {
  try {
    const pkg = JSON.parse(await readFile(path.join(cwd, "package.json"), "utf8")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    return new Set([
      ...Object.keys(pkg.dependencies ?? {}),
      ...Object.keys(pkg.devDependencies ?? {}),
    ]);
  } catch {
    return new Set();
  }
}

/** The installed icon file: the file of the lock's `icon` item that imports the pack. */
async function iconFileOf(cwd: string): Promise<{ path: string; source: string } | undefined> {
  const lock = await readLock(cwd);
  for (const file of Object.keys(lock.items.icon?.files ?? {})) {
    const source = await readFile(path.join(cwd, file), "utf8").catch(() => null);
    if (source !== null && isIconFile(source)) return { path: file, source };
  }
  return undefined;
}

interface SettingsChange {
  /** kolam.json as it will be written. */
  raw: Record<string, unknown>;
  /** Other files written with it, relative to the project. */
  extra?: { path: string; content: string; existed: boolean }[];
}

/**
 * Writes new icon settings: kolam.json, the installed icon file's pack lines (and its lock hash,
 * when nobody had edited it), then installs the packages the pack needs. Backed up first, so
 * `kolam restore` undoes it.
 */
async function applySettings(
  ctx: Context,
  change: SettingsChange,
): Promise<{
  config: KolamJson;
  iconFile?: string;
  packages: string[];
  backup: string;
}> {
  const { cwd, out } = ctx;
  const config = parseConfig(change.raw);
  const iconFile = await iconFileOf(cwd);
  const lock = await readLock(cwd);
  const extra = change.extra ?? [];
  const backup = await createBackup(cwd, {
    created: extra.filter((file) => !file.existed).map((file) => file.path),
    modified: [
      configFile,
      ...extra.filter((file) => file.existed).map((file) => file.path),
      ...(iconFile ? [iconFile.path] : []),
    ],
    deleted: [],
    lockBefore: structuredClone(lock),
  });
  for (const file of extra) {
    await mkdir(path.dirname(path.join(cwd, file.path)), { recursive: true });
    await writeFile(path.join(cwd, file.path), file.content);
  }
  await writeFile(path.join(cwd, configFile), `${JSON.stringify(change.raw, null, 2)}\n`);
  if (iconFile) {
    const next = applyIconSettings(iconFile.source, config);
    if (next !== iconFile.source) {
      await writeFile(path.join(cwd, iconFile.path), next);
      // An icon file nobody edited stays "as installed", so updates fast-forward it.
      const locked = lock.items.icon;
      if (locked && locked.files[iconFile.path] === integrity(Buffer.from(iconFile.source))) {
        locked.files[iconFile.path] = integrity(Buffer.from(next));
        await writeLock(cwd, lock);
      }
    }
  }
  const present = await installedPackages(cwd);
  const packages = iconPackPackages(config).filter((name) => !present.has(name));
  const project = await detectProject(cwd);
  if (!(await installPackages(cwd, project.packageManager, packages))) {
    throw new KolamError(
      "E_VALIDATION",
      `Installing npm packages failed. kolam.json is updated; run: ${addCommand(project.packageManager, packages).join(" ")}`,
    );
  }
  if (!out.json && iconFile) out.ok(`${iconFile.path} draws with ${packLabel(config)}`);
  return { config, ...(iconFile ? { iconFile: iconFile.path } : {}), packages, backup };
}

/**
 * `kolam icons use <pack>`: switches the project to another ready-made pack. Sets `iconLibrary`
 * in kolam.json, points the installed icon file at the pack and installs its package, so every
 * component draws with it without any other edit.
 */
export async function iconsUse(ctx: Context, _options: object, args: string[]): Promise<unknown> {
  const [given] = args;
  if (!given) throw unknownPack("");
  const pack = builtInPacks.find((id) => id === given.toLowerCase());
  if (!pack) throw unknownPack(given);
  const { raw } = await requireConfig(ctx.cwd);
  const next: Record<string, unknown> = { ...raw, iconLibrary: pack };
  // A style belongs to one pack; another pack starts from its own default.
  if (raw.iconLibrary !== pack) delete next.iconStyle;
  const applied = await applySettings(ctx, { raw: next });
  if (!ctx.out.json) {
    ctx.out.ok(`kolam.json → "iconLibrary": "${pack}"`);
    if (applied.packages.length > 0) ctx.out.ok(`Installed ${applied.packages.join(", ")}`);
    ctx.out.line(`Done. Components draw their icons with ${iconPackInfo(pack).label}.`);
  }
  return {
    iconLibrary: pack,
    packages: applied.packages,
    ...(applied.iconFile ? { iconFile: applied.iconFile } : {}),
    backup: applied.backup,
  };
}

/** The names of the project's custom pack: one per SVG in its folder. */
async function customPackNames(cwd: string, config: KolamJson): Promise<Set<string>> {
  const dir = config.customIconPack?.dir;
  if (!dir) return new Set();
  const files = await readdir(path.join(cwd, dir)).catch(() => [] as string[]);
  return new Set(files.filter((file) => /\.svg$/i.test(file)).map(iconNameFromFile));
}

export interface MissingIcon {
  name: string;
  pack: string;
}

/**
 * The used names the project's pack can't draw, and who draws them instead. A name mapped in
 * `iconMap` to one the pack has is fine; a map target the pack lacks leaves the name missing.
 */
export async function missingIconsFor(
  cwd: string,
  config: KolamJson,
  used: Iterable<string>,
): Promise<(MissingIcon & { using: string })[]> {
  const custom = config.iconLibrary === "custom" ? await customPackNames(cwd, config) : null;
  const fallback = fallbackPack(config);
  const label = packLabel(config);
  const missing: (MissingIcon & { using: string })[] = [];
  for (const name of [...used].sort()) {
    const target = config.iconMap?.[name];
    if (custom) {
      // A custom pack warns for each name it doesn't draw itself; its fallback pack draws it.
      const fine = target
        ? custom.has(target) || packHas(fallback, target, kolamNames)
        : custom.has(name);
      if (fine) continue;
      const using = packHas(fallback, name, kolamNames) ? iconPackInfo(fallback).label : "Lucide";
      missing.push({ name, pack: label, using });
      continue;
    }
    if (packHas(config.iconLibrary as BuiltInIconPackId, target ?? name, kolamNames)) continue;
    missing.push({ name, pack: label, using: "Lucide" });
  }
  return missing;
}

/** Prints the two lines for a missing name. */
export function warnMissingIcon(ctx: Context, missing: MissingIcon & { using: string }): void {
  const other = iconAlternatives[missing.name] ?? "star";
  ctx.out.warn(`"${missing.name}" isn't in ${missing.pack}. Using ${missing.using} for it.`);
  if (!ctx.out.json) {
    ctx.out.line(
      `  Map it to another icon in kolam.json → "iconMap": { "${missing.name}": "${other}" }`,
    );
  }
}

/**
 * `kolam icons check`: counts the icon names the project's source uses and warns about each one
 * its pack lacks, which Lucide draws instead. Exits 0 with warnings (1 with --strict).
 */
export async function iconsCheck(ctx: Context): Promise<unknown> {
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  const used = await iconNamesInProject(cwd);
  const custom = config.iconLibrary === "custom" ? await customPackNames(cwd, config) : new Set();
  // Only names a pack could draw count: the Kolam names and the custom pack's own.
  const known = [...used].filter((name) => kolamNames.has(name) || custom.has(name));
  const missing = await missingIconsFor(cwd, config, known);
  if (!out.json) out.ok(`${known.length} icons used in your project`);
  for (const entry of missing) warnMissingIcon(ctx, entry);
  return {
    used: known.length,
    missing: missing.map(({ name, pack }) => ({ name, pack })),
  };
}

export interface AddPackOptions {
  name?: string;
  fallback?: string;
}

/**
 * `kolam icons add-pack <dir> --name <name>`: turns a folder of 24 × 24 SVGs into a custom pack.
 * Each file becomes an icon named after it, written as a component into
 * `<aliases.lib>/icons/<name>/`; colours become currentColor and anything that could run code
 * or load another file is removed. kolam.json gets `iconLibrary: "custom"` and `customIconPack`.
 * A file that didn't change keeps its generated file as it is.
 */
export async function iconsAddPack(
  ctx: Context,
  options: AddPackOptions,
  args: string[],
): Promise<unknown> {
  const { cwd, out } = ctx;
  const [dirArg] = args;
  if (!dirArg) {
    throw new KolamError(
      "E_VALIDATION",
      "Name the folder of SVGs, such as kolam icons add-pack ./brand-icons --name brand.",
    );
  }
  const name = options.name?.trim();
  if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    const message = "Give the pack a kebab-case --name, such as --name brand.";
    throw new KolamError("E_VALIDATION", message, { fields: [{ path: "name", message }] });
  }
  const fallback = (options.fallback ?? "lucide").toLowerCase();
  if (!builtInPacks.includes(fallback as BuiltInIconPackId)) {
    const message = `--fallback must be one of: ${builtInPacks.join(", ")}.`;
    throw new KolamError("E_VALIDATION", message, { fields: [{ path: "fallback", message }] });
  }
  const { raw, config } = await requireConfig(cwd);
  const source = path.resolve(cwd, dirArg);
  let files: string[];
  try {
    files = (await readdir(source)).filter((file) => /\.svg$/i.test(file)).sort();
  } catch {
    throw new KolamError("E_VALIDATION", `Couldn't read the folder ${dirArg}.`);
  }
  if (files.length === 0) throw new KolamError("E_VALIDATION", `${dirArg} has no .svg files.`);

  // Two files with one name would overwrite each other: stop before writing anything.
  const byName = new Map<string, string>();
  for (const file of files) {
    const iconName = iconNameFromFile(file);
    const other = byName.get(iconName);
    if (other) {
      throw new KolamError(
        "E_VALIDATION",
        `"${other}" and "${file}" both become the icon "${iconName}". Rename one of them. Nothing was written.`,
      );
    }
    if (!iconName)
      throw new KolamError("E_VALIDATION", `"${file}" has no letters or digits to name it by.`);
    byName.set(iconName, file);
  }

  const libDir = aliasToDirectory(config.aliases.lib, await readTsconfigPaths(cwd)).replace(
    /^\.\//,
    "",
  );
  const outDir = path.posix.join(libDir, "icons", name);
  const dirLabel = path.relative(cwd, source).split(path.sep).join("/") || ".";
  const shownDir = dirLabel.startsWith(".") ? dirLabel : `./${dirLabel}`;
  const skipped: { file: string; reason: string }[] = [];
  const cleaned: { file: string; removed: string[] }[] = [];
  const icons: { name: string; file: string; path: string; content: string }[] = [];
  for (const [iconName, file] of byName) {
    let svg: ReturnType<typeof parseSvg>;
    try {
      svg = parseSvg(await readFile(path.join(source, file), "utf8"));
    } catch (error) {
      skipped.push({ file, reason: `it isn't a valid SVG: ${(error as Error).message}` });
      continue;
    }
    const problem = gridProblem(svg);
    if (problem) {
      skipped.push({ file, reason: problem });
      continue;
    }
    const result = cleanSvg(svg);
    if (result.removed.length > 0) cleaned.push({ file, removed: result.removed });
    icons.push({
      name: iconName,
      file,
      path: `${outDir}/${iconName}.tsx`,
      content: iconComponentSource(iconName, `${shownDir}/${file}`, result.root),
    });
  }
  if (icons.length === 0) {
    for (const { file, reason } of skipped) out.warn(`Skipped "${file}": ${reason}.`);
    throw new KolamError("E_VALIDATION", `None of the SVGs in ${dirArg} could be used.`);
  }

  const index = {
    path: `${outDir}/index.ts`,
    content: packIndexSource(
      name,
      shownDir,
      fallback,
      icons.map((icon) => icon.name),
    ),
  };
  const changed: { path: string; content: string; existed: boolean }[] = [];
  let unchanged = 0;
  for (const file of [...icons, index]) {
    const target = path.join(cwd, file.path);
    const current = await readFile(target, "utf8").catch(() => null);
    if (current === file.content) {
      unchanged++;
      continue;
    }
    changed.push({ path: file.path, content: file.content, existed: current !== null });
  }

  const next: Record<string, unknown> = {
    ...raw,
    iconLibrary: "custom",
    customIconPack: { name, dir: shownDir, fallback },
  };
  const applied = await applySettings(ctx, { raw: next, extra: changed });

  if (!out.json) {
    out.ok(`${icons.length} ${icons.length === 1 ? "icon" : "icons"} in ${name} → ${outDir}`);
    for (const file of changed) out.line(`  ${file.path}  ${file.existed ? "updated" : "written"}`);
    if (unchanged > 0) out.line(`  ${unchanged} unchanged`);
  }
  for (const { file, reason } of skipped) out.warn(`Skipped "${file}": ${reason}.`);
  for (const { file, removed } of cleaned)
    out.warn(`Cleaned "${file}": removed ${removed.join(", ")}.`);
  if (!out.json) {
    out.ok(
      `kolam.json → "iconLibrary": "custom", "customIconPack": { "name": "${name}", "dir": "${shownDir}", "fallback": "${fallback}" }`,
    );
    if (applied.packages.length > 0) out.ok(`Installed ${applied.packages.join(", ")}`);
    out.line(
      `Done. Names not in ${name} are drawn by ${iconPackInfo(fallback as BuiltInIconPackId).label}.`,
    );
  }
  return {
    pack: name,
    dir: shownDir,
    fallback,
    out: outDir,
    icons: icons.map((icon) => ({
      name: icon.name,
      file: icon.file,
      component: componentName(icon.name),
    })),
    written: changed.map((file) => file.path),
    unchanged,
    skipped,
    cleaned,
    packages: applied.packages,
    backup: applied.backup,
  };
}
