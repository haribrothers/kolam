import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { KolamError, passToThemeProvider, selectPackages } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import { missingIconsFor, warnMissingIcon } from "./commands/icons";
import type { Context } from "./context";
import { iconNamesIn } from "./icons/scan";
import { iconPackPackages, isIconFile } from "./icons/settings";
import {
  commitInstall,
  type FilePlan,
  planInstall,
  preferAll,
  type Resolved,
  unresolved,
  unresolvedError,
} from "./install";
import { askConflicts, runMergeView } from "./merge-view/run";
import { addImport, hasImport, importSpecifier } from "./motion/css-import";
import { detectProject } from "./project/detect";
import { addCommand, installPackages } from "./project/package-manager";

export interface RunInstallOptions {
  dryRun?: boolean;
  allowPackages?: boolean;
  prefer?: "yours" | "registry";
  /** `--no-tui`: sequential prompts instead of the full-screen merge view. */
  tui?: boolean;
  /** Writes the human summary once files are written. */
  report: (plans: FilePlan[], written: Set<Resolved>) => void;
  configFor?: (entry: Resolved) => KolamJson;
  /** Other files the run changes afterwards, backed up with it (migrate's kolam.json). */
  extraModified?: string[];
}

/** The kinds whose CSS file the project's CSS file imports: it styles nothing until then. */
const importedCss = new Set(["motion-preset", "effect"]);

/**
 * The CSS files of the run's motion presets and effects that the project's CSS file doesn't
 * import yet, as import specifiers. A preset's CSS only plays, and an effect's only draws, once
 * that file imports it.
 */
async function presetImports(
  cwd: string,
  config: KolamJson,
  plans: FilePlan[],
): Promise<{ entry: Resolved; specifier: string }[]> {
  const presets = plans.filter(
    (plan) => importedCss.has(plan.entry.item.kind) && plan.path.endsWith(".css"),
  );
  if (presets.length === 0) return [];
  const css = await readFile(path.join(cwd, config.tailwind.css), "utf8").catch(() => null);
  if (css === null) {
    throw new KolamError(
      "E_VALIDATION",
      `Couldn't read ${config.tailwind.css}. Set tailwind.css in kolam.json to the CSS file that imports Tailwind.`,
    );
  }
  return presets
    .map((plan) => ({
      entry: plan.entry,
      specifier: importSpecifier(config.tailwind.css, plan.path),
    }))
    .filter(({ specifier }) => !hasImport(css, specifier));
}

function result(plans: FilePlan[], packages: string[], backup?: string) {
  const entries = [...new Set(plans.map((p) => p.entry))];
  return {
    items: entries.map((entry) => ({
      name: entry.source.id,
      registry: entry.source.registry,
      version: entry.item.version,
      ...(entry.source.github ? { ref: entry.source.github.sha } : {}),
      status: entry.item.status,
      pro: false,
      files: plans
        .filter((p) => p.entry === entry)
        .map((p) => ({ path: p.path, status: p.status })),
    })),
    conflicts: plans.flatMap((p) =>
      (p.hunks ?? []).flatMap((h, i) =>
        h.kind === "conflict" && !p.choices.has(i) && p.manual === undefined
          ? [
              {
                path: p.path,
                range: `@@ -${h.yoursStart},${h.yours.length} +${h.theirsStart},${h.theirs.length}`,
                label: h.label,
                yours: h.yours.join("\n"),
                registry: h.theirs.join("\n"),
              },
            ]
          : [],
      ),
    ),
    packages,
    ...(backup ? { backup } : {}),
  };
}

/**
 * The shared run of add, update and migrate: plan every file, settle npm packages, resolve
 * conflicts (--prefer, the merge view, or exit 2 when it can't ask), back up, write and record.
 */
export async function runInstall(
  ctx: Context,
  config: KolamJson,
  lock: KolamLock,
  resolved: Resolved[],
  options: RunInstallOptions,
): Promise<unknown> {
  const { cwd, out } = ctx;
  const configFor = options.configFor ?? (() => config);
  const plans = await planInstall(ctx, config, lock, resolved, { configFor });

  // Two items from different registries can't own the same file.
  const owners = new Map<string, string>();
  for (const [id, locked] of Object.entries(lock.items)) {
    for (const file of Object.keys(locked.files)) owners.set(file, id);
  }
  for (const plan of plans) {
    const owner = owners.get(plan.path);
    if (
      owner &&
      owner !== plan.entry.source.id &&
      lock.items[owner]?.registry !== plan.entry.source.registry
    ) {
      throw new KolamError(
        "E_VALIDATION",
        `${plan.entry.source.id} and ${owner} both write ${plan.path}. Set a different aliases.ui for one of them or remove the other first.`,
      );
    }
  }

  // npm packages: Kolam's are installed at the end; other registries' need a yes first.
  const project = await detectProject(cwd);
  const pkg = JSON.parse(await readFile(path.join(cwd, "package.json"), "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  const present = (name: string) =>
    Boolean(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]);
  const packages = new Set<string>();
  for (const entry of resolved) {
    // The icon file draws with the project's pack, so that pack's package comes with it.
    const iconPack = entry.item.files.some((file) => isIconFile(file.content))
      ? iconPackPackages(configFor(entry))
      : [];
    const wanted = [...new Set([...selectPackages(entry.item, configFor(entry)), ...iconPack])]
      .sort()
      .filter((name) => !present(name));
    if (wanted.length === 0) continue;
    if (entry.source.registry !== "kolam" && !options.allowPackages) {
      const message = `${entry.source.id} wants to install npm packages: ${wanted.join(", ")}.`;
      if (ctx.options.yes || !ctx.interactive) {
        const error = new KolamError(
          "E_CONFIRM_REQUIRED",
          `${message} Run without --yes to review them, or pass --allow-packages.`,
        );
        // The item and its packages travel with the error, for --json and the MCP server.
        (error as KolamError & { result?: unknown }).result = {
          item: entry.source.id,
          packages: wanted,
        };
        throw error;
      }
      const yes = await confirm({
        message: `${message} Install these npm packages?`,
        initialValue: false,
      });
      if (isCancel(yes) || !yes)
        throw new KolamError("E_CONFIRM_REQUIRED", `${message} Nothing was written.`);
    }
    for (const name of wanted) packages.add(name);
  }

  const imports = await presetImports(cwd, config, plans);

  if (options.dryRun) {
    out.line("Dry run. Nothing was written.");
    for (const plan of plans) {
      const label =
        plan.status === "written"
          ? "would write"
          : plan.status === "fast-forward"
            ? "would update"
            : plan.status;
      out.line(`  ${plan.path}  ${label}`);
    }
    for (const { specifier } of imports) {
      out.line(`  ${config.tailwind.css}  would import ${specifier}`);
    }
    if (packages.size > 0) out.line(`  npm packages: ${[...packages].join(", ")}`);
    return {
      dryRun: true,
      ...result(plans, [...packages]),
      ...(imports.length > 0
        ? { css: { path: config.tailwind.css, imports: imports.map((i) => i.specifier) } }
        : {}),
    };
  }

  const conflicts = unresolved(plans);
  if (conflicts > 0) {
    if (options.prefer) {
      preferAll(plans, options.prefer);
    } else if (ctx.interactive && !ctx.options.yes) {
      for (const plan of plans.filter((p) => p.status === "conflict")) {
        out.warn(
          `${plan.entry.source.id} — you edited ${plan.path} and ${plan.entry.item.version} is available`,
        );
      }
      const answer =
        options.tui === false
          ? await askConflicts(plans, (l) => out.line(l))
          : await runMergeView(plans);
      if (answer === "quit") {
        throw new KolamError("E_MERGE_UNRESOLVED", "Quit without changes. Nothing was written.");
      }
    }
  }

  const committed = await commitInstall(ctx, lock, plans, configFor, [
    ...(options.extraModified ?? []),
    ...(imports.length > 0 ? [config.tailwind.css] : []),
  ]);
  const written = new Set(committed.complete);
  // A preset whose files were written is imported by the project's CSS file, once.
  const toImport = imports.filter(({ entry }) => written.has(entry));
  if (toImport.length > 0) {
    const cssFile = path.join(cwd, config.tailwind.css);
    let css = await readFile(cssFile, "utf8");
    for (const { specifier } of toImport) css = addImport(css, specifier);
    await writeFile(cssFile, css);
  }
  options.report(plans, written);
  // An item that asks for an icon the project's pack lacks gets one warning per name.
  const iconsUsed = new Set<string>();
  for (const plan of plans) {
    if (!written.has(plan.entry) || !/\.[cm]?[jt]sx?$/.test(plan.path)) continue;
    for (const name of iconNamesIn(plan.theirs.toString("utf8"))) iconsUsed.add(name);
  }
  if (iconsUsed.size > 0) {
    for (const missing of await missingIconsFor(cwd, config, iconsUsed)) {
      warnMissingIcon(ctx, missing);
    }
  }
  for (const { specifier } of toImport) {
    out.ok(`${config.tailwind.css} imports ${specifier}`);
  }
  if (committed.backup && plans.some((p) => p.yours && committed.written.includes(p))) {
    out.line(`Your file is backed up to ${committed.backup}`);
  }

  // An effect runs once it is passed to ThemeProvider: each one asked for says how.
  const effects = resolved
    .filter((entry) => entry.requested && entry.item.kind === "effect" && written.has(entry))
    .map((entry) => ({ name: entry.source.id, next: passToThemeProvider(entry.item.name) }));
  for (const effect of effects) out.line(effect.next);

  const left = unresolved(plans);
  const summary = {
    ...result(plans, [...packages], committed.backup),
    ...(toImport.length > 0
      ? { css: { path: config.tailwind.css, imports: toImport.map((i) => i.specifier) } }
      : {}),
    ...(effects.length > 0 ? { effects } : {}),
  };
  if (left > 0) throw unresolvedError(left, summary);

  if (!(await installPackages(cwd, project.packageManager, [...packages]))) {
    throw new KolamError(
      "E_VALIDATION",
      `Installing npm packages failed. Your files are written; run: ${addCommand(project.packageManager, [...packages]).join(" ")}`,
    );
  }
  return summary;
}
