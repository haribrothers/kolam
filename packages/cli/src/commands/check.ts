import { stat } from "node:fs/promises";
import path from "node:path";
import { loadRegistryProject, manifestFile } from "../author/project";
import { type RenderResult, renderChecks } from "../author/render-checks";
import { staticChecks } from "../author/static-checks";
import type { Context } from "../context";
import { checkEffects, effectsFolder, readProjectEffects } from "../motion/effects";
import { checkPresets, presetFolder, readProjectPresets } from "../motion/presets";
import { readConfig } from "../project/config";

export interface CheckOptions {
  strictStatus?: boolean;
}

const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/**
 * `kolam check`: the static checks of `kolam build` with raw values as errors, plus imports of
 * Base UI or Radix that skip the project's UI folder, then the render checks (labels and roles,
 * contrast, both primitives, reduced motion). Exit 1 on any ✖ line; ! lines fail only with --strict.
 */
export async function check(ctx: Context, options: CheckOptions): Promise<unknown> {
  const { out } = ctx;
  const own = await projectMotion(ctx);
  if (own) return own;
  const project = await loadRegistryProject(ctx.cwd);
  const checks = await staticChecks(ctx, project, {
    mode: "check",
    staging: true,
    ...(options.strictStatus ? { strictStatus: true } : {}),
  });
  const { errors, warnings } = checks;
  const render: RenderResult = await renderChecks(ctx, project, checks.result);
  const failed: string[] = [];
  const fail = (text: string) => {
    failed.push(text);
    out.fail(text);
  };
  const group = (lines: { text: string }[], passed: string) => {
    if (lines.length === 0) out.ok(passed);
    for (const line of lines) fail(line.text);
  };

  for (const line of errors.filter(
    (l) => !["raw values", "secrets", "primitives"].includes(l.group),
  )) {
    fail(line.text);
  }
  for (const line of warnings) out.warn(line.text);
  const imports = errors.filter((line) => line.group === "primitives");
  if (render.skipped) {
    out.warn(render.skipped);
    for (const line of imports) fail(line.text);
  } else {
    group(render.labels, `Labels and roles on ${plural(render.items, "item")}`);
    group(render.contrast, "Contrast 4.5:1 in light and dark");
    group([...imports, ...render.primitives], "Works with Base UI and Radix");
    group(render.motion, "Respects reduced motion");
    for (const note of render.notes) out.warn(note);
  }
  for (const line of errors.filter((l) => l.group === "raw values")) fail(line.text);
  group(
    errors.filter((line) => line.group === "secrets"),
    "No secrets in files",
  );

  const warningCount = out.warnings;
  if (!out.json) {
    if (failed.length > 0) out.line(out.danger(`${failed.length} to fix before you publish`));
    else if (warningCount > 0)
      out.line(out.caution(`Nothing to fix. ${plural(warningCount, "warning")} to look at.`));
    else out.line("Ready to publish.");
  }
  if (failed.length > 0) process.exitCode = 1;
  return {
    ok: failed.length === 0,
    errors: failed,
    warnings: [
      ...warnings.map((line) => line.text),
      ...(render.skipped ? [render.skipped] : []),
      ...render.notes,
    ],
    renderChecks: render.skipped ? "skipped" : "ran",
  };
}

/**
 * In an app (a project with kolam.json and no kolam-registry.json) that has motion presets or
 * component effects of its own, `kolam check` checks those. A preset declares a reduced-motion
 * form and doesn't take a built-in preset's name, and a raw duration gets a ! line that names the
 * nearest token. An effect declares a reduced-motion form, and one whose `data-slot` no component
 * of the project has gets a ! line: it does nothing. Undefined when there is nothing of the kind
 * to check, so the registry checks run (or say what is missing).
 */
async function projectMotion(ctx: Context): Promise<unknown> {
  const { cwd, out } = ctx;
  if (await stat(path.join(cwd, manifestFile)).catch(() => null)) return undefined;
  const loaded = await readConfig(cwd);
  if (!loaded) return undefined;
  const presetsIn = await presetFolder(cwd, loaded.config);
  const effectsIn = await effectsFolder(cwd, loaded.config);
  const presetInputs = await readProjectPresets(cwd, presetsIn);
  const effectInputs = await readProjectEffects(cwd, effectsIn);
  if (presetInputs.length === 0 && effectInputs.length === 0) return undefined;

  const presets = checkPresets(presetInputs);
  const effects = await checkEffects(cwd, effectsIn, effectInputs);
  const errors = [...presets.errors, ...effects.errors];
  const warnings = [...presets.warnings, ...effects.warnings];
  for (const text of errors) out.fail(text);
  for (const text of warnings) out.warn(text);
  if (!out.json) {
    const failing = [
      ...(presets.errors.length > 0 ? [presetsIn] : []),
      ...(effects.errors.length > 0 ? [effectsIn] : []),
    ];
    const checked = [
      ...(presets.presets.length > 0
        ? [`${plural(presets.presets.length, "motion preset")} in ${presetsIn}`]
        : []),
      ...(effects.effects.length > 0
        ? [`${plural(effects.effects.length, "effect")} in ${effectsIn}`]
        : []),
    ];
    if (errors.length > 0) {
      out.line(out.danger(`${errors.length} to fix in ${failing.join(" and ")}`));
    } else if (warnings.length > 0)
      out.line(out.caution(`Nothing to fix. ${plural(warnings.length, "warning")} to look at.`));
    else out.ok(`${checked.join(" and ")}: nothing to fix`);
  }
  if (errors.length > 0) process.exitCode = 1;
  return {
    ok: errors.length === 0,
    errors,
    warnings,
    presets: presets.presets,
    effects: effects.effects,
    renderChecks: "skipped",
  };
}
