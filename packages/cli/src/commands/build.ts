import path from "node:path";
import {
  checkNames,
  planRegistryOutput,
  themeTokenCount,
  writeRegistryOutput,
} from "@kolamui/registry";
import { loadRegistryProject } from "../author/project";
import { type CheckGroup, type CheckLine, staticChecks } from "../author/static-checks";
import type { Context } from "../context";

export interface BuildOptions {
  includeInternal?: boolean;
  out?: string;
  strictStatus?: boolean;
}

/** The groups on the build's "Checks:" line, in order, with how they are written. */
const buildGroups: { group: CheckGroup; label: string }[] = [
  ...checkNames
    .filter((name) => name !== "aliases" && name !== "status")
    .map((name) => ({ group: name, label: name === "secrets" ? "no secrets" : name })),
  { group: "aliases", label: "aliases" },
  { group: "raw values", label: "raw values" },
  { group: "status", label: "status" },
];

export function checksLine(errors: CheckLine[], warnings: CheckLine[]): string {
  const mark = (group: CheckGroup) =>
    errors.some((line) => line.group === group)
      ? "✖"
      : warnings.some((line) => line.group === group)
        ? "!"
        : "✔";
  return `Checks: ${buildGroups.map(({ group, label }) => `${label} ${mark(group)}`).join(" ")}`;
}

const kilobytes = (bytes: number) => `${(bytes / 1000).toFixed(1)} kB`;
const plural = (count: number, one: string, many = `${one}s`) =>
  `${count} ${count === 1 ? one : many}`;

/**
 * `kolam build`: runs the static checks, then writes `<out>/<name>.json`, the immutable
 * `<out>/<name>/<version>.json`, `<name>.md` for items with docs, and `index.json`. Any ✖ line (or
 * any ! line with --strict) leaves every file in the output folder as it was.
 */
export async function build(ctx: Context, options: BuildOptions): Promise<unknown> {
  const started = performance.now();
  const { out } = ctx;
  const project = await loadRegistryProject(ctx.cwd);
  const checks = await staticChecks(ctx, project, {
    mode: "build",
    ...(options.includeInternal ? { staging: true } : {}),
    ...(options.strictStatus ? { strictStatus: true } : {}),
  });
  const { result, warnings } = checks;
  const errors = [...checks.errors];
  const outDir = path.resolve(ctx.cwd, options.out ?? "public/r");
  const shown = path.relative(ctx.cwd, outDir).split(path.sep).join("/") || ".";

  const plan =
    errors.length === 0 ? await planRegistryOutput(outDir, result.items, result.index) : undefined;
  for (const changed of plan?.changedVersions ?? []) {
    errors.push({
      group: "files",
      item: changed.name,
      text: `${changed.name} ${changed.version} is already built with different content. Bump its version.`,
    });
  }
  const blocked = errors.length > 0 || (Boolean(ctx.options.strict) && warnings.length > 0);
  const summary = {
    ok: !blocked,
    out: shown,
    errors: errors.map(({ group, text, item }) => ({ check: group, message: text, item })),
    warnings: warnings.map(({ group, text, item }) => ({ check: group, message: text, item })),
    skipped: result.skipped,
  };

  if (blocked || !plan) {
    for (const line of errors) out.fail(line.text);
    for (const line of warnings) out.warn(line.text);
    if (!out.json) {
      out.line(checksLine(errors, warnings));
      out.line(out.danger(`Nothing in ${shown} was changed.`));
    }
    process.exitCode = 1;
    return { ...summary, items: [] };
  }

  await writeRegistryOutput(outDir, plan.files);
  const items = result.items.map((item) => {
    const latest = plan.files.find((file) => file.path === `${item.name}.json`);
    const bytes = Buffer.byteLength(latest?.content ?? "");
    const tokens = item.kind === "theme" ? themeTokenCount(item) : undefined;
    return {
      name: item.name,
      version: item.version,
      status: item.status,
      path: `${shown}/${item.name}.json`,
      files: item.files.length,
      ...(tokens !== undefined ? { tokens } : {}),
      bytes,
    };
  });
  for (const item of items) {
    const size =
      item.tokens !== undefined ? plural(item.tokens, "token") : plural(item.files, "file");
    out.ok(`${item.name} → ${item.path} · ${size} · ${kilobytes(item.bytes)}`);
  }
  out.ok(`${shown}/index.json index of ${plural(items.length, "item")}`);
  for (const line of warnings) out.warn(line.text);
  if (!out.json) {
    out.line(checksLine(errors, warnings));
    if (result.skipped.length > 0) {
      out.line(`${plural(result.skipped.length, "internal item")} skipped`);
    }
    const seconds = ((performance.now() - started) / 1000).toFixed(1);
    out.line(`Built ${plural(items.length, "item")} in ${seconds} s`);
  }
  return { ...summary, items, index: `${shown}/index.json` };
}
