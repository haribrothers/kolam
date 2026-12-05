import { loadRegistryProject } from "../author/project";
import { type RenderResult, renderChecks } from "../author/render-checks";
import { staticChecks } from "../author/static-checks";
import type { Context } from "../context";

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
