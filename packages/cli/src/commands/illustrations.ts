import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { aliasToDirectory, integrity, KolamError, readTsconfigPaths } from "@kolamui/registry";
import type { Context } from "../context";
import { cleanSvg, componentName, iconNameFromFile, parseSvg } from "../icons/svg";
import {
  applyIllustrationSettings,
  drawingViewBox,
  illustrationComponentSource,
  illustrationPackIndexSource,
  illustrationRecolour,
  isIllustrationFile,
} from "../illustrations/art";
import { createBackup } from "../project/backup";
import { configFile, parseConfig, readLock, requireConfig, writeLock } from "../project/config";

export interface AddIllustrationPackOptions {
  name?: string;
  keepColours?: boolean;
}

/** The installed Illustration file: the file of the lock's `illustration` item with the packs line. */
async function illustrationFileOf(
  cwd: string,
): Promise<{ path: string; source: string } | undefined> {
  const lock = await readLock(cwd);
  for (const file of Object.keys(lock.items.illustration?.files ?? {})) {
    const source = await readFile(path.join(cwd, file), "utf8").catch(() => null);
    if (source !== null && isIllustrationFile(source)) return { path: file, source };
  }
  return undefined;
}

/**
 * `kolam illustrations add-pack <dir> --name <name> [--keep-colours]`: turns a folder of SVGs into
 * drawings named `<name>/<file name in kebab-case>`, written as components into
 * `<aliases.lib>/illustrations/<name>/`. Anything that could run code or load another file is
 * removed, and the colours map to the theme's foreground, accent and faint-foreground unless
 * `--keep-colours` is set. kolam.json gets the pack in `illustrationPacks`, and the installed
 * Illustration file imports it. A file that didn't change keeps its drawing as it is.
 */
export async function illustrationsAddPack(
  ctx: Context,
  options: AddIllustrationPackOptions,
  args: string[],
): Promise<unknown> {
  const { cwd, out } = ctx;
  const [dirArg] = args;
  if (!dirArg) {
    throw new KolamError(
      "E_VALIDATION",
      "Name the folder of SVGs, such as kolam illustrations add-pack ./brand-art --name brand.",
    );
  }
  const name = options.name?.trim();
  if (!name || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
    const message = "Give the pack a kebab-case --name, such as --name brand.";
    throw new KolamError("E_VALIDATION", message, { fields: [{ path: "name", message }] });
  }
  const keepColours = options.keepColours === true;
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
    const drawing = iconNameFromFile(file);
    if (!drawing) {
      throw new KolamError("E_VALIDATION", `"${file}" has no letters or digits to name it by.`);
    }
    const other = byName.get(drawing);
    if (other) {
      throw new KolamError(
        "E_VALIDATION",
        `"${other}" and "${file}" both become the illustration "${name}/${drawing}". Rename one of them. Nothing was written.`,
      );
    }
    byName.set(drawing, file);
  }

  const libDir = aliasToDirectory(config.aliases.lib, await readTsconfigPaths(cwd)).replace(
    /^\.\//,
    "",
  );
  const outDir = path.posix.join(libDir, "illustrations", name);
  const dirLabel = path.relative(cwd, source).split(path.sep).join("/") || ".";
  const shownDir = dirLabel.startsWith(".") ? dirLabel : `./${dirLabel}`;
  const skipped: { file: string; reason: string }[] = [];
  const cleaned: { file: string; removed: string[] }[] = [];
  const drawings: { name: string; file: string; path: string; content: string }[] = [];
  for (const [drawing, file] of byName) {
    let svg: ReturnType<typeof parseSvg>;
    try {
      svg = parseSvg(await readFile(path.join(source, file), "utf8"));
    } catch (error) {
      skipped.push({ file, reason: `it isn't a valid SVG: ${(error as Error).message}` });
      continue;
    }
    const viewBox = drawingViewBox(svg);
    if (!viewBox) {
      skipped.push({ file, reason: "it has no viewBox, or width and height, to size it by" });
      continue;
    }
    const result = cleanSvg(svg, illustrationRecolour(svg, keepColours));
    if (result.removed.length > 0) cleaned.push({ file, removed: result.removed });
    drawings.push({
      name: drawing,
      file,
      path: `${outDir}/${drawing}.tsx`,
      content: illustrationComponentSource(drawing, `${shownDir}/${file}`, result.root, viewBox),
    });
  }
  if (drawings.length === 0) {
    for (const { file, reason } of skipped) out.warn(`Skipped "${file}": ${reason}.`);
    throw new KolamError("E_VALIDATION", `None of the SVGs in ${dirArg} could be used.`);
  }

  const index = {
    path: `${outDir}/index.ts`,
    content: illustrationPackIndexSource(
      name,
      shownDir,
      drawings.map((drawing) => drawing.name),
    ),
  };
  const changed: { path: string; content: string; existed: boolean }[] = [];
  let unchanged = 0;
  for (const file of [...drawings, index]) {
    const current = await readFile(path.join(cwd, file.path), "utf8").catch(() => null);
    if (current === file.content) {
      unchanged++;
      continue;
    }
    changed.push({ path: file.path, content: file.content, existed: current !== null });
  }

  const entry = { name, dir: shownDir, keepColours };
  const packs = Array.isArray(raw.illustrationPacks)
    ? (raw.illustrationPacks as { name?: unknown }[]).filter((pack) => pack.name !== name)
    : [];
  const next: Record<string, unknown> = { ...raw, illustrationPacks: [...packs, entry] };
  const nextConfig = parseConfig(next);

  const lock = await readLock(cwd);
  const illustrationFile = await illustrationFileOf(cwd);
  const backup = await createBackup(cwd, {
    created: changed.filter((file) => !file.existed).map((file) => file.path),
    modified: [
      configFile,
      ...changed.filter((file) => file.existed).map((file) => file.path),
      ...(illustrationFile ? [illustrationFile.path] : []),
    ],
    deleted: [],
    lockBefore: structuredClone(lock),
  });
  for (const file of changed) {
    await mkdir(path.dirname(path.join(cwd, file.path)), { recursive: true });
    await writeFile(path.join(cwd, file.path), file.content);
  }
  await writeFile(path.join(cwd, configFile), `${JSON.stringify(next, null, 2)}\n`);
  if (illustrationFile) {
    const updated = applyIllustrationSettings(illustrationFile.source, nextConfig);
    if (updated !== illustrationFile.source) {
      await writeFile(path.join(cwd, illustrationFile.path), updated);
      // A file nobody edited stays "as installed", so updates fast-forward it.
      const locked = lock.items.illustration;
      if (
        locked &&
        locked.files[illustrationFile.path] === integrity(Buffer.from(illustrationFile.source))
      ) {
        locked.files[illustrationFile.path] = integrity(Buffer.from(updated));
        await writeLock(cwd, lock);
      }
    }
  }

  if (!out.json) {
    out.ok(
      `${drawings.length} ${drawings.length === 1 ? "illustration" : "illustrations"} in ${name} → ${outDir}`,
    );
    for (const file of changed) out.line(`  ${file.path}  ${file.existed ? "updated" : "written"}`);
    if (unchanged > 0) out.line(`  ${unchanged} unchanged`);
  }
  for (const { file, reason } of skipped) out.warn(`Skipped "${file}": ${reason}.`);
  for (const { file, removed } of cleaned)
    out.warn(`Cleaned "${file}": removed ${removed.join(", ")}.`);
  if (!out.json) {
    out.ok(
      `kolam.json → "illustrationPacks": [{ "name": "${name}", "dir": "${shownDir}", "keepColours": ${keepColours} }]`,
    );
    if (illustrationFile) out.ok(`${illustrationFile.path} draws ${name}/<name>`);
    else out.line("  Add the Illustration component to draw them: kolam add illustration");
    out.line(
      `Done. Draw one with <Illustration name="${name}/${drawings[0]?.name ?? "<name>"}" />.`,
    );
  }
  return {
    pack: name,
    dir: shownDir,
    keepColours,
    out: outDir,
    illustrations: drawings.map((drawing) => ({
      name: `${name}/${drawing.name}`,
      file: drawing.file,
      component: componentName(drawing.name),
    })),
    written: changed.map((file) => file.path),
    unchanged,
    skipped,
    cleaned,
    ...(illustrationFile ? { illustrationFile: illustrationFile.path } : {}),
    backup,
  };
}
