import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { KolamError, motionPresetFiles, motionPresetNameProblem } from "@kolamui/registry";
import type { Context } from "../context";
import { addImport, hasImport, importSpecifier } from "../motion/css-import";
import { presetFolder } from "../motion/presets";
import { createBackup } from "../project/backup";
import { readLock, requireConfig } from "../project/config";
import { projectPackages } from "../project/fonts";

export interface MotionNewOptions {
  dryRun?: boolean;
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * `kolam motion new <name>`: scaffolds a motion preset of the project's own. Writes
 * `<aliases.lib>/motion/<name>.css` (keyframes, a `[data-motion="<name>"]` rule on the motion
 * tokens and a reduced-motion fade) and `<name>.ts` (`defineMotionPreset()` and the type that adds
 * the name to `preset`), and imports the CSS in the project's CSS file. A built-in name or one
 * already taken is refused, and nothing is written.
 */
export async function motionNew(
  ctx: Context,
  options: MotionNewOptions,
  args: string[],
): Promise<unknown> {
  const [name] = args;
  if (!name) {
    throw new KolamError("E_VALIDATION", "Name the preset, such as kolam motion new drop-in.");
  }
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  const problem = motionPresetNameProblem(name);
  if (problem) {
    throw new KolamError("E_VALIDATION", problem, { fields: [{ path: "name", message: problem }] });
  }

  const folder = await presetFolder(cwd, config);
  const preset = motionPresetFiles(name);
  const files = [preset.css, preset.module].map((file) => ({
    path: `${folder}/${file.name}`,
    content: file.content,
  }));
  for (const file of files) {
    if (await exists(path.join(cwd, file.path))) {
      const message = `There's already a preset called ${name} (${file.path}). Pick another name, or edit that file.`;
      throw new KolamError("E_VALIDATION", message, { fields: [{ path: "name", message }] });
    }
  }

  const cssPath = config.tailwind.css;
  let css: string;
  try {
    css = await readFile(path.join(cwd, cssPath), "utf8");
  } catch {
    throw new KolamError(
      "E_VALIDATION",
      `Couldn't read ${cssPath}. Set tailwind.css in kolam.json to the CSS file that imports Tailwind.`,
    );
  }
  const [cssFile, moduleFile] = files as [(typeof files)[number], (typeof files)[number]];
  const specifier = importSpecifier(cssPath, cssFile.path);
  const imported = hasImport(css, specifier);
  const moduleImport = `${config.aliases.lib}/${path.posix.basename(folder)}/${name}`;
  const result = {
    name,
    files: files.map((file) => ({ path: file.path, status: "written" })),
    css: { path: cssPath, import: specifier, status: imported ? "kept" : "edited" },
    module: moduleImport,
  };

  if (options.dryRun) {
    if (!out.json) {
      out.line("Dry run. Nothing was written.");
      for (const file of files) out.line(`  ${file.path}  would write`);
      out.line(`  ${cssPath}  ${imported ? "already imports it" : `would import ${specifier}`}`);
    }
    return { dryRun: true, ...result };
  }

  // `kolam restore` undoes the run: it deletes the two files and puts the CSS file back.
  const backup = await createBackup(cwd, {
    created: files.map((file) => file.path),
    modified: imported ? [] : [cssPath],
    deleted: [],
    lockBefore: await readLock(cwd),
  });
  for (const file of files) {
    await mkdir(path.dirname(path.join(cwd, file.path)), { recursive: true });
    await writeFile(path.join(cwd, file.path), file.content);
  }
  if (!imported) await writeFile(path.join(cwd, cssPath), addImport(css, specifier));

  if (!out.json) {
    out.ok(`${cssFile.path}  keyframes, tokens and a reduced-motion fade`);
    out.ok(`${moduleFile.path}  defineMotionPreset() and the name's type`);
    out.ok(imported ? `${cssPath} already imports it` : `${cssPath} imports the CSS`);
  }
  if (!(await projectPackages(cwd)).has("@kolamui/motion")) {
    out.warn("This project doesn't have @kolamui/motion yet. Add it with npx kolamui add motion.");
  }
  if (!out.json) {
    out.line(
      `Next: shape the movement in ${path.posix.basename(cssFile.path)}, add import "${moduleImport}" where your app starts, then use <Motion preset="${name}">.`,
    );
  }
  return { ...result, backup };
}
