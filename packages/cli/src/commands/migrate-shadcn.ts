import { cp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { isCancel, select } from "@clack/prompts";
import {
  diffLines,
  fetchItem,
  formatDiff,
  installedPrimitives,
  integrity,
  isKolamError,
  KolamError,
  packageName,
  readTsconfigPaths,
  selectPackages,
  twoWayConflicts,
} from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import { tokens } from "@kolamui/tokens";
import type { Context } from "../context";
import { type FilePlan, type Resolved, transformedFiles } from "../install";
import { runMergeView } from "../merge-view/run";
import {
  exportedNames,
  type ModuleRewrite,
  type PackageRewrite,
  rewriteImports,
} from "../migrate/shadcn/codemod";
import { convertTheme } from "../migrate/shadcn/css";
import { shadcnMap } from "../migrate/shadcn/map";
import {
  type Action,
  buildPlan,
  type ComponentRow,
  type ComponentsJson,
  gitState,
  type MigrationPlan,
  readComponentsJson,
  sourceFiles,
  uiDirectory,
} from "../migrate/shadcn/plan";
import { migrationReport } from "../migrate/shadcn/report";
import { type BackupManifest, createBackup } from "../project/backup";
import { configFile, lockFile, parseConfig, readLock, writeLock } from "../project/config";
import { detectProject, type ProjectInfo } from "../project/detect";
import { addCommand, installPackages } from "../project/package-manager";
import { checkStatus, resolveAll, sourceFor } from "../resolve";

export interface MigrateShadcnOptions {
  dryRun?: boolean;
  allowDirty?: boolean;
  /** `--no-tui`: plain diffs and prompts instead of the full-screen view. */
  tui?: boolean;
  /** Comma-separated shadcn/ui components to replace without asking. */
  replace?: string;
  /** Comma-separated shadcn/ui components to keep without asking. */
  keep?: string;
}

const reportFile = "kolam-migration.md";
const themeName = "shadcn";
const unsupported =
  "Kolam needs TypeScript, React 19 and Tailwind 4. Run kolam doctor to see what’s missing.";
const tailwindUpgrade = "https://tailwindcss.com/docs/upgrade-guide";
const kolamIcons = ["lucide", "phosphor", "tabler", "heroicons", "remix", "hugeicons"];

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

const withoutExtension = (file: string) => file.replace(/\.[cm]?[jt]sx?$/, "");

/** Prints the project check: framework, Tailwind, aliases and git. True when supported. */
function printChecks(
  ctx: Context,
  project: ProjectInfo,
  css: string | null,
  git: string,
  ui: string,
): boolean {
  const { out } = ctx;
  const react = project.react !== null && project.react >= 19;
  const tailwind = project.tailwind !== null && Number(project.tailwind.split(".")[0]) >= 4;
  const stack = [
    project.framework?.label ?? "React app",
    project.react === null ? "no React" : `React ${project.react}`,
    project.typescript ? "TypeScript" : "JavaScript",
  ].join(" · ");
  if (!out.json) {
    if (react && project.typescript) out.ok(stack);
    else out.fail(stack);
    const tw = `Tailwind CSS ${project.tailwind ?? "not found"}${css ? ` in ${css}` : ""}`;
    if (tailwind) out.ok(tw);
    else out.fail(tw);
    if (project.alias) {
      const target = project.alias.target.replace(/^\.\//, "");
      out.ok(
        `Import alias ${project.alias.prefix}/* → ${target === "." ? "." : `./${target}`}/* · components in ${ui}`,
      );
    } else {
      out.warn(`No import alias in tsconfig.json · components in ${ui}`);
    }
    if (git === "clean") out.ok("Git tree is clean");
    else if (git === "dirty") out.warn("Git tree has uncommitted changes");
    else out.warn("Not a git repository. The backup in .kolam/backup is the way back.");
  }
  return react && tailwind && project.typescript;
}

function printPlan(ctx: Context, plan: MigrationPlan): void {
  const { out } = ctx;
  if (out.json) return;
  const base = (file: string) => path.posix.basename(file);
  const width = Math.max(0, ...plan.matched.map((r) => `${base(r.file)} → ${r.kolam}`.length)) + 2;
  out.line();
  out.line(
    `Matched · ${plan.matched.length} ${plan.matched.length === 1 ? "component" : "components"}`,
  );
  for (const row of plan.matched) {
    const flags = [row.state, ...(row.propsDiffer ? ["props differ"] : [])].join(" · ");
    out.line(`  ${`${base(row.file)} → ${row.kolam}`.padEnd(width)}${out.muted(flags)}`);
  }
  if (plan.unmatched.length > 0) {
    out.line(`No Kolam match · ${plan.unmatched.length}`);
    for (const file of plan.unmatched) out.line(`  ${base(file)}`);
  }
  if (plan.foreign.length > 0) {
    out.line(`Not from shadcn/ui — left as is · ${plan.foreign.length}`);
    for (const file of plan.foreign) out.line(`  ${base(file)}`);
  }
  const { mapped, kept } = plan.variables;
  out.line(`CSS variables · ${mapped.length} to map, ${kept.length} kept`);
  for (const name of kept) out.line(`  ${name}`);
  out.line(`Files to edit · ${plan.files.length}`);
  for (const file of plan.files) out.line(`  ${file}`);
  if (plan.blocks.length > 0) {
    out.line(`Blocks aren't converted yet. These stay as they are: ${plan.blocks.join(", ")}`);
  }
  out.line();
}

function planJson(plan: MigrationPlan) {
  return {
    matched: plan.matched.map((r) => ({
      file: r.file,
      kolam: r.kolam,
      state: r.state,
      propsDiffer: r.propsDiffer,
      ...(r.entry.props ? { props: r.entry.props } : {}),
      default: r.default,
    })),
    unmatched: plan.unmatched,
    foreign: plan.foreign,
    variables: plan.variables,
    files: plan.files,
    blocks: plan.blocks,
  };
}

function names(list: string | undefined): string[] {
  return (list ?? "")
    .split(",")
    .map((n) => n.trim().replace(/\.[jt]sx?$/, ""))
    .filter(Boolean);
}

/** The person's pick for each matched component: flags first, then prompts or the defaults. */
export async function choose(
  ctx: Context,
  options: MigrateShadcnOptions,
  plan: MigrationPlan,
  config: KolamJson,
): Promise<Map<ComponentRow, "replace" | "keep">> {
  const picks = new Map<ComponentRow, "replace" | "keep">();
  const byName = new Map(plan.matched.map((r) => [r.name, r]));
  for (const [flag, action] of [
    ["replace", "replace"],
    ["keep", "keep"],
  ] as const) {
    for (const name of names(options[flag])) {
      const row = byName.get(name);
      if (!row) {
        throw new KolamError(
          "E_VALIDATION",
          `--${flag} names ${name}, which isn't a matched component. Use one of ${[...byName.keys()].join(", ") || "none"}.`,
          { fields: [{ path: flag, message: `${name} isn't a matched component.` }] },
        );
      }
      picks.set(row, action);
    }
  }
  const open = plan.matched.filter((r) => !picks.has(r));
  if (open.length === 0) return picks;
  if (ctx.options.yes) {
    // Review needs a person, so under --yes it keeps the file.
    for (const row of open) picks.set(row, row.default === "replace" ? "replace" : "keep");
    return picks;
  }
  if (!ctx.interactive) {
    throw new KolamError(
      "E_VALIDATION",
      "This run can't ask questions. Pass --yes to take the defaults, or name components with --replace and --keep.",
      { fields: [{ path: "yes", message: "Pass --yes, --replace or --keep." }] },
    );
  }
  for (const row of open) {
    const label = `${path.posix.basename(row.file)} → ${row.kolam} (${[row.state, ...(row.propsDiffer ? ["props differ"] : [])].join(", ")})`;
    const answer = await select({
      message: label,
      initialValue: row.default,
      options: [
        { value: "replace", label: "Replace with Kolam (backup kept)" },
        { value: "keep", label: "Keep mine (unmanaged)" },
        {
          value: "review",
          label: "Review diff",
          ...(row.entry.props ? { hint: row.entry.props } : {}),
        },
      ],
    });
    if (isCancel(answer)) throw new KolamError("E_VALIDATION", "Cancelled. Nothing was written.");
    let action = answer as Action;
    if (action === "review") action = await review(ctx, options, row, config);
    picks.set(row, action === "replace" ? "replace" : "keep");
  }
  return picks;
}

/** Shows the file next to the Kolam item, then asks Replace or Keep. */
async function review(
  ctx: Context,
  options: MigrateShadcnOptions,
  row: ComponentRow,
  config: KolamJson,
): Promise<"replace" | "keep"> {
  const source = sourceFor(row.kolam, ctx, config);
  const item = await fetchItem(source.config, source.name);
  const [theirs] = await transformedFiles(item, ctx.cwd, config);
  const yours = await readFile(path.join(ctx.cwd, row.file), "utf8");
  const kolamText = theirs?.content.toString("utf8") ?? "";
  if (options.tui === false) {
    ctx.out.line(`${row.file} (yours) → ${theirs?.path ?? row.kolam} (Kolam ${item.version})`);
    for (const line of formatDiff(diffLines(yours, kolamText))) ctx.out.line(line);
  } else {
    const entry: Resolved = { source, item, requested: true };
    const plan: FilePlan = {
      entry,
      path: row.file,
      theirs: Buffer.from(kolamText),
      yours: Buffer.from(yours),
      status: "conflict",
      hunks: twoWayConflicts(yours, kolamText),
      choices: new Map(),
      noBase: true,
    };
    await runMergeView([plan]);
  }
  const answer = await select({
    message: `${path.posix.basename(row.file)} → ${row.kolam}`,
    initialValue: "keep",
    options: [
      { value: "replace", label: "Replace with Kolam (backup kept)" },
      { value: "keep", label: "Keep mine (unmanaged)" },
    ],
  });
  if (isCancel(answer)) throw new KolamError("E_VALIDATION", "Cancelled. Nothing was written.");
  return answer as "replace" | "keep";
}

/** kolam.json from components.json: aliases, rsc, icons, primitives, CSS path, a local theme. */
function kolamJsonFrom(
  ctx: Context,
  components: ComponentsJson,
  css: string,
  primitives: "radix" | "base-ui",
): { raw: Record<string, unknown>; warnings: string[] } {
  const warnings: string[] = [];
  const aliases = components.aliases ?? {};
  const lib = aliases.lib ?? (aliases.utils ? path.posix.dirname(aliases.utils) : undefined);
  const icon = components.iconLibrary ?? "lucide";
  const iconLibrary = kolamIcons.includes(icon) ? icon : "lucide";
  if (iconLibrary !== icon) {
    warnings.push(
      `Kolam has no ${icon} icon set, so kolam.json uses lucide. Change iconLibrary to pick another.`,
    );
  }
  const raw: Record<string, unknown> = {
    $schema: "https://kolamui.com/schema.json",
    kolam: ctx.version,
    primitives,
    ...(components.rsc !== undefined ? { rsc: components.rsc } : {}),
    tailwind: {
      css,
      ...(components.tailwind?.prefix ? { prefix: components.tailwind.prefix } : {}),
    },
    theme: `local:${themeName}`,
    iconLibrary,
    aliases: Object.fromEntries(
      Object.entries({
        components: aliases.components,
        ui: aliases.ui,
        lib,
        hooks: aliases.hooks,
      }).filter(([, v]) => v !== undefined),
    ),
  };
  return { raw, warnings };
}

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

/** Base UI when components.json names a Base UI style or the app has Base UI and no Radix. */
function primitivesOf(components: ComponentsJson, pkg: PackageJson): "radix" | "base-ui" {
  const deps = { ...pkg.devDependencies, ...pkg.dependencies };
  const radix = Object.keys(deps).some((n) => n === "radix-ui" || n.startsWith("@radix-ui/"));
  const baseUi = Object.keys(deps).some(
    (n) => n === "@base-ui/react" || n === "@base-ui-components/react",
  );
  if (components.style?.startsWith("base-")) return "base-ui";
  return baseUi && !radix ? "base-ui" : "radix";
}

/** Puts every file back from a backup and deletes the files the run created. */
async function rollback(root: string, backup: string, manifest: BackupManifest): Promise<void> {
  const dir = path.join(root, backup);
  for (const file of [...manifest.modified, ...manifest.deleted]) {
    const from = path.join(dir, file);
    if (!(await exists(from))) continue;
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await cp(from, path.join(root, file));
  }
  for (const file of manifest.created) await rm(path.join(root, file), { force: true });
  await rm(dir, { recursive: true, force: true });
}

const lockfiles = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "bun.lockb"];

/**
 * `kolam migrate from-shadcn`: checks a shadcn/ui project, prints the plan, asks per component,
 * then (after one backup) writes kolam.json, a Kolam theme from the CSS variables, the Kolam items,
 * rewritten imports, kolam.lock and kolam-migration.md. Any failure part-way puts every file back.
 */
export async function migrateFromShadcn(
  ctx: Context,
  options: MigrateShadcnOptions,
): Promise<unknown> {
  const { cwd, out } = ctx;
  if (!out.json) out.line(`kolam ${ctx.version}`);
  if (await exists(path.join(cwd, configFile))) {
    throw new KolamError(
      "E_ALREADY_SET_UP",
      "kolam.json already exists. Run kolam doctor to check your setup.",
    );
  }
  const components = await readComponentsJson(cwd);
  if (!components) {
    throw new KolamError(
      "E_UNSUPPORTED_SETUP",
      "There's no components.json here, so this isn't a shadcn/ui project. Run kolam init to set up Kolam.",
    );
  }
  const project = await detectProject(cwd);
  const cssPath = components.tailwind?.css?.replace(/^\.\//, "") || project.css;
  const git = await gitState(cwd);
  const paths = await readTsconfigPaths(cwd);
  const ui = uiDirectory(components, paths);
  if (!printChecks(ctx, project, cssPath, git, ui)) {
    const tailwindMajor = project.tailwind ? Number(project.tailwind.split(".")[0]) : null;
    if (tailwindMajor !== null && tailwindMajor < 4 && !out.json) {
      out.line(`Upgrade to Tailwind 4 first: ${tailwindUpgrade}`);
    }
    throw new KolamError("E_UNSUPPORTED_SETUP", unsupported);
  }
  if (!cssPath || !(await exists(path.join(cwd, cssPath)))) {
    throw new KolamError(
      "E_VALIDATION",
      "Couldn't find the CSS file that imports Tailwind. Set tailwind.css in components.json to that file.",
    );
  }
  if (git === "dirty" && !options.dryRun && !options.allowDirty) {
    throw new KolamError(
      "E_DIRTY_TREE",
      "Commit or stash your changes first, so you can review the migration as one diff.",
    );
  }

  const cssText = await readFile(path.join(cwd, cssPath), "utf8");
  const pkg = JSON.parse(await readFile(path.join(cwd, "package.json"), "utf8")) as PackageJson;
  const has = (name: string) => Boolean(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]);
  const usesNextThemes = has("next-themes");
  const plan = await buildPlan({
    root: cwd,
    componentsJson: components,
    paths,
    css: { path: cssPath, text: cssText },
    map: shadcnMap,
    nextThemes: usesNextThemes,
  });
  printPlan(ctx, plan);
  if (options.dryRun) {
    if (!out.json) out.line("Dry run. Nothing was written.");
    return { dryRun: true, plan: planJson(plan) };
  }

  const { raw, warnings } = kolamJsonFrom(ctx, components, cssPath, primitivesOf(components, pkg));
  const config = parseConfig(raw);
  const lock = await readLock(cwd);
  const lockBefore = structuredClone(lock);
  const picks = await choose(ctx, options, plan, config);

  let step = "fetching Kolam items";
  try {
    // Kolam items for the replaced components, the items they use, and theme-provider for next-themes.
    const replacedRows = plan.matched.filter((r) => picks.get(r) === "replace");
    const wanted = [...new Set(replacedRows.map((r) => r.kolam))];
    if (usesNextThemes) wanted.push("theme-provider");
    const resolved = wanted.length > 0 ? await resolveAll(ctx, config, lock, wanted) : [];
    for (const entry of resolved) checkStatus(ctx, config, entry);

    step = "planning the Kolam files";
    const replacing = new Set(replacedRows.map((r) => r.file));
    const writes = new Map<string, Buffer>();
    const installed: { entry: Resolved; files: { path: string; content: Buffer }[] }[] = [];
    const fallback = new Set<string>();
    for (const entry of resolved) {
      const files = await transformedFiles(entry.item, cwd, config);
      const blocked: string[] = [];
      for (const file of files) {
        if (replacing.has(file.path) || writes.has(file.path)) continue;
        try {
          const current = await readFile(path.join(cwd, file.path));
          if (!current.equals(file.content)) blocked.push(file.path);
        } catch {
          // A new file.
        }
      }
      if (blocked.length > 0) {
        warnings.push(
          `${entry.source.id} wasn't installed: ${blocked.join(", ")} is your own file. ${entry.requested ? "The shadcn/ui file was kept." : "Items that use it import yours."}`,
        );
        if (entry.requested) fallback.add(entry.source.id);
        continue;
      }
      for (const file of files) writes.set(file.path, file.content);
      installed.push({ entry, files });
    }
    for (const row of replacedRows) if (fallback.has(row.kolam)) picks.set(row, "keep");
    const replaced = plan.matched.filter((r) => picks.get(r) === "replace");
    const kept = plan.matched.filter((r) => picks.get(r) === "keep");
    const mainFile = (kolam: string) =>
      installed
        .find((i) => i.entry.source.id === kolam)
        ?.files.find((f) => /\.[jt]sx?$/.test(f.path));
    const deleted = replaced.map((r) => r.file).filter((file) => !writes.has(file));

    step = "converting the theme";
    const conversion = convertTheme(cssText, { tokens, map: shadcnMap.variables, name: themeName });
    writes.set(cssPath, Buffer.from(conversion.css));

    step = "rewriting imports";
    const modules: ModuleRewrite[] = [];
    const packageRewrites: PackageRewrite[] = [];
    for (const row of replaced) {
      const main = mainFile(row.kolam);
      if (!main) continue;
      const provides = exportedNames(main.content.toString("utf8"));
      modules.push({
        from: withoutExtension(row.file),
        to: withoutExtension(main.path),
        exports: row.entry.exports ?? {},
        provides,
        kolam: row.kolam,
      });
      const uiAlias = config.aliases.ui;
      for (const name of row.entry.packageImports ?? []) {
        packageRewrites.push({
          name,
          ...(/^[@~#]/.test(uiAlias)
            ? { specifier: `${uiAlias}/${path.posix.basename(withoutExtension(main.path))}` }
            : { to: withoutExtension(main.path) }),
          provides,
          kolam: row.kolam,
        });
      }
    }
    const candidates = new Map<string, string>();
    for (const file of await sourceFiles(cwd)) {
      if (replacing.has(file) || writes.has(file)) continue;
      candidates.set(file, await readFile(path.join(cwd, file), "utf8"));
    }
    const codemod = await rewriteImports({
      files: candidates,
      paths,
      modules,
      packages: packageRewrites,
      themeAttribute: usesNextThemes,
    });
    for (const [file, text] of codemod.changed) writes.set(file, Buffer.from(text));
    for (const left of codemod.kept) {
      warnings.push(`${left.file} still imports ${left.names.join(", ")} from ${left.name}.`);
    }

    // npm packages only replaced components used, which no remaining file imports.
    const remaining = [...candidates.entries()].map(
      ([file, text]) => codemod.changed.get(file) ?? text,
    );
    const imports = (name: string) =>
      remaining.some((text) =>
        new RegExp(`from\\s+["']${name.replace(/[/.]/g, "\\$&")}(?:/[^"']*)?["']`).test(text),
      );
    const removable = [...new Set(replaced.flatMap((r) => r.entry.packages ?? []))]
      .filter((name) => has(name) && !imports(name))
      .sort();

    const packages = [
      ...new Set(installed.flatMap(({ entry }) => selectPackages(entry.item, config))),
    ]
      .filter((spec) => !has(packageName(spec)))
      .sort();

    // Everything the run touches, backed up once before anything is written.
    const created: string[] = [];
    const modified: string[] = [];
    for (const file of writes.keys()) {
      if (await exists(path.join(cwd, file))) modified.push(file);
      else created.push(file);
    }
    for (const file of [configFile, lockFile, reportFile]) {
      if (await exists(path.join(cwd, file))) modified.push(file);
      else created.push(file);
    }
    if (packages.length > 0) {
      modified.push("package.json");
      for (const file of lockfiles) if (await exists(path.join(cwd, file))) modified.push(file);
    }
    const manifest: BackupManifest = { created, modified, deleted, lockBefore };
    step = "backing up";
    const backup = await createBackup(cwd, manifest);
    const timestamp = backup.replace(/\/$/, "").split("/").pop() as string;

    try {
      step = "writing files";
      for (const [file, content] of writes) {
        await mkdir(path.dirname(path.join(cwd, file)), { recursive: true });
        await writeFile(path.join(cwd, file), content);
      }
      step = "removing replaced files";
      for (const file of deleted) await rm(path.join(cwd, file), { force: true });

      step = "writing kolam.json";
      await writeFile(path.join(cwd, configFile), `${JSON.stringify(raw, null, 2)}\n`);

      step = "writing kolam.lock";
      const nextLock: KolamLock = structuredClone(lock);
      for (const { entry, files } of installed) {
        const primitives = installedPrimitives(entry.item, config);
        const needs = selectPackages(entry.item, config);
        nextLock.items[entry.source.id] = {
          version: entry.item.version,
          registry: entry.source.registry,
          status: entry.item.status,
          ...(primitives ? { primitives } : {}),
          ...(entry.source.override ? { source: entry.source.override } : {}),
          ...(entry.item.uses?.length ? { uses: entry.item.uses } : {}),
          ...(needs.length > 0 ? { packages: needs } : {}),
          files: Object.fromEntries(files.map((f) => [f.path, integrity(f.content)])),
        };
      }
      await writeLock(cwd, nextLock);

      step = "writing kolam-migration.md";
      const pm = project.packageManager;
      const check = `\`${pm} run typecheck\` or \`${pm} run build\``;
      const versionOf = (kolam: string) =>
        installed.find((i) => i.entry.source.id === kolam)?.entry.item.version ?? "";
      await writeFile(
        path.join(cwd, reportFile),
        migrationReport({
          backup,
          css: cssPath,
          replaced: replaced.map((r) => ({
            file: r.file,
            kolam: r.kolam,
            version: versionOf(r.kolam),
            path: mainFile(r.kolam)?.path ?? r.file,
          })),
          kept: kept.map((r) => ({
            file: r.file,
            kolam: r.kolam,
            reason: fallback.has(r.kolam)
              ? "its file is your own"
              : r.state === "unchanged"
                ? "you chose to keep it"
                : `${r.state}, kept as yours`,
          })),
          unmatched: plan.unmatched,
          foreign: plan.foreign,
          variables: conversion.plan,
          themes: conversion.themes,
          contrast: conversion.warnings,
          missing: codemod.missing,
          warnings: [
            ...replaced.flatMap((r) => (r.entry.props ? [`${r.file}: ${r.entry.props}`] : [])),
            ...warnings,
          ],
          removable,
          blocks: plan.blocks,
          usesNextThemes,
          check,
        }),
      );

      step = "installing npm packages";
      if (!(await installPackages(cwd, project.packageManager, packages))) {
        throw new KolamError(
          "E_VALIDATION",
          `${addCommand(project.packageManager, packages).join(" ")} failed.`,
        );
      }
    } catch (error) {
      await rollback(cwd, backup, manifest);
      const message = error instanceof Error ? error.message : String(error);
      throw new KolamError(
        isKolamError(error) ? error.code : "E_VALIDATION",
        `The migration stopped while ${step}: ${message} Every file is back as it was.`,
      );
    }

    if (!out.json) {
      if (replaced.length > 0) {
        out.ok(
          `Replaced ${replaced.length} ${replaced.length === 1 ? "component" : "components"}: ${replaced
            .map((r) => (r.kolam === r.name ? r.name : `${r.name} → ${r.kolam}`))
            .join(", ")}`,
        );
      }
      if (kept.length > 0) out.line(`Kept as your own code: ${kept.map((r) => r.name).join(", ")}`);
      out.ok(`Wrote kolam.json → "theme": "local:${themeName}"`);
      out.ok(`Converted ${conversion.plan.mapped.length} CSS variables in ${cssPath}`);
      if (codemod.changed.size > 0) {
        out.ok(
          `Rewrote imports in ${codemod.changed.size} ${codemod.changed.size === 1 ? "file" : "files"}`,
        );
      }
      for (const c of conversion.warnings) {
        out.warn(`--${c.token} on --${c.ground} is ${c.ratio}:1 in ${c.mode} mode, below 4.5:1`);
      }
      for (const m of codemod.missing) {
        out.warn(`${m.file} imports ${m.name}, which Kolam's ${m.kolam} doesn't export`);
      }
      for (const w of warnings) out.warn(w);
      out.ok(`Wrote ${reportFile}`);
      out.line(`Backed up to ${backup}. Undo it all with kolam restore ${timestamp}`);
      out.line(
        `Next: ${project.packageManager} run typecheck or ${project.packageManager} run build, then kolam doctor.`,
      );
    }

    return {
      plan: planJson(plan),
      components: plan.matched.map((r) => ({ file: r.file, kolam: r.kolam, action: picks.get(r) })),
      config: raw,
      css: {
        path: cssPath,
        mapped: conversion.plan.mapped,
        kept: conversion.plan.kept,
        themes: conversion.themes,
        contrast: conversion.warnings,
      },
      items: installed.map(({ entry, files }) => ({
        name: entry.source.id,
        registry: entry.source.registry,
        version: entry.item.version,
        status: entry.item.status,
        pro: false,
        files: files.map((f) => ({ path: f.path, status: "written" })),
      })),
      imports: { files: [...codemod.changed.keys()].sort(), missing: codemod.missing },
      deleted,
      packages,
      removable,
      warnings,
      report: reportFile,
      backup,
    };
  } catch (error) {
    if (isKolamError(error) && error.message.startsWith("The migration stopped")) throw error;
    const message = error instanceof Error ? error.message : String(error);
    throw new KolamError(
      isKolamError(error) ? error.code : "E_VALIDATION",
      `The migration stopped while ${step}: ${message} Nothing was written.`,
    );
  }
}
