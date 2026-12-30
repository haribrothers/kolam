import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { KolamError, packageName, passToThemeProvider, selectPackages } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import { missingIconsFor, warnMissingIcon } from "./commands/icons";
import type { Context } from "./context";
import { iconNamesIn } from "./icons/scan";
import { iconPackPackages, isIconFile } from "./icons/settings";
import {
  type CommitResult,
  commitInstall,
  type FilePlan,
  openConflicts,
  planInstall,
  preferAll,
  type Resolved,
  unresolved,
  unresolvedError,
} from "./install";
import { askConflicts, runMergeView } from "./merge-view/run";
import { addImport, hasImport, importSpecifier } from "./motion/css-import";
import { lockFile } from "./project/config";
import { detectProject, type PackageManager } from "./project/detect";
import { addCommand, installPackages, uninterrupted } from "./project/package-manager";
import {
  type PluginsPlan,
  planPlugins,
  planRoutes,
  type RoutesPlan,
} from "./project/template-routes";
import { packageFiles, remember } from "./project/undo";
import { Cancelled } from "./prompts";

export interface RunInstallOptions {
  dryRun?: boolean;
  allowPackages?: boolean;
  prefer?: "yours" | "registry";
  /** For update: leaves `src/routes.tsx` and the Vite config alone. */
  keepRoutes?: boolean;
  /** `--no-tui`: sequential prompts instead of the full-screen merge view. */
  tui?: boolean;
  /** Writes the human summary once files are written. */
  report: (plans: FilePlan[], written: Set<Resolved>) => void;
  configFor?: (entry: Resolved) => KolamJson;
  /** Other files the run changes afterwards, backed up with it (migrate's kolam.json). */
  extraModified?: string[];
  /**
   * For a run that sets a project up too: it writes everything or nothing. An open conflict stops
   * it before the first file, and a failure, npm's included, puts every file back.
   */
  setup?: {
    /** The files `write` writes. */
    files: string[];
    /** Writes the project's settings, just before the items' files. */
    write: () => Promise<void>;
    /** npm packages the settings need, installed with the items'. */
    packages: string[];
    /** What to say when files here differ from the items' and nobody can be asked. */
    onConflict: (files: string[]) => KolamError;
  };
  /** The package manager to install with; the lockfile's when left out. */
  packageManager?: PackageManager;
  /** Leaves npm to the caller: a new app installs once, when it is in place. */
  leavePackages?: boolean;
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

/** What a run changes in the project's own files for a template: its routes and its Vite plugins. */
interface OwnFiles {
  routes?: RoutesPlan;
  plugins?: PluginsPlan;
}

/** The rows of the project's own files in a template's files. */
function ownRows({ routes, plugins }: OwnFiles, entry: Resolved) {
  const rows = [];
  if (routes?.entries.includes(entry)) {
    const { path: file, status, added, skipped } = routes;
    rows.push({ path: file, status, routes: { added, skipped } });
  }
  if (plugins?.entries.includes(entry)) {
    const { path: file, status, added, byHand } = plugins;
    rows.push({ path: file, status, plugins: { added, ...(byHand ? { byHand } : {}) } });
  }
  return rows;
}

function result(plans: FilePlan[], packages: string[], own: OwnFiles, backup?: string) {
  const entries = [...new Set(plans.map((p) => p.entry))];
  return {
    items: entries.map((entry) => ({
      name: entry.source.id,
      registry: entry.source.registry,
      version: entry.item.version,
      ...(entry.source.github ? { ref: entry.source.github.sha } : {}),
      status: entry.item.status,
      pro: false,
      files: [
        ...plans.filter((p) => p.entry === entry).map((p) => ({ path: p.path, status: p.status })),
        ...ownRows(own, entry),
      ],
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
 * Settles the pages of a template that are already there: `--prefer registry` replaces them, a
 * person is asked about each, and any other run leaves them.
 */
export async function settlePages(
  ctx: Context,
  plans: FilePlan[],
  prefer: RunInstallOptions["prefer"],
) {
  for (const plan of plans.filter((p) => p.status === "skipped")) {
    if (prefer === "registry") plan.status = "written";
    else if (!prefer && ctx.interactive && !ctx.options.yes) {
      const yes = await confirm({
        message: `Overwrite ${plan.path}? A backup is kept.`,
        initialValue: false,
      });
      if (isCancel(yes)) throw new Cancelled();
      if (yes) plan.status = "written";
    }
  }
}

/** Says what became of a template's pages, its routes and its Vite plugins. */
function reportPages(ctx: Context, plans: FilePlan[], { routes, plugins }: OwnFiles): void {
  const { out } = ctx;
  for (const plan of plans.filter((p) => p.status === "skipped")) {
    out.line(`Skipped ${plan.path} (already exists)`);
  }
  if (plugins && plugins.added.length > 0) {
    out.ok(`Added ${plugins.added.join(", ")} to the plugins in ${plugins.path}`);
  }
  if (plugins?.byHand) {
    out.warn(
      `${plugins.path} has no plugins list Kolam can add to. The template needs these lines there, so add them yourself:`,
    );
    for (const line of plugins.byHand.split("\n")) out.line(line ? `    ${line}` : "");
  }
  if (!routes) return;
  for (const route of routes.skipped) {
    out.line(`Skipped ${route} in ${routes.path} (already exists)`);
  }
  if (routes.status === "written") {
    out.line(`Created ${routes.path}. Add it to your router: \`createBrowserRouter([...routes])\``);
  } else if (routes.added.length > 0) {
    out.ok(`Added ${routes.added.join(", ")} to ${routes.path}`);
  }
  if (routes.byHand) {
    out.warn(`${routes.path} has no routes array to add to. Add these routes yourself:`);
    for (const line of routes.byHand.split("\n")) out.line(line ? `    ${line}` : "");
  }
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
  // An item may name a package with the version it is built for; the project's own version stays.
  const present = (spec: string) => {
    const name = packageName(spec);
    return Boolean(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]);
  };
  const packages = new Set<string>(options.setup?.packages);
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

  const templates = resolved.filter((entry) => entry.item.kind === "template");
  // A template's pages import from react-router, which a project may only have through
  // react-router-dom: the same version, by its own name.
  const dom = pkg.dependencies?.["react-router-dom"] ?? pkg.devDependencies?.["react-router-dom"];
  if (templates.length > 0 && dom && !present("react-router")) packages.add(`react-router@${dom}`);

  // Updating a template never touches the routes: one the owner took out stays out.
  const adding = templates.filter((entry) => !options.keepRoutes && entry.requested);
  const routes = await planRoutes(cwd, config, adding);
  const plugins = await planPlugins(cwd, config, adding);
  const imports = await presetImports(cwd, config, plans);

  if (options.dryRun) {
    out.line("Dry run. Nothing was written.");
    for (const plan of plans) {
      const label =
        plan.status === "written"
          ? "would write"
          : plan.status === "fast-forward"
            ? "would update"
            : plan.status === "skipped"
              ? "already exists, would ask"
              : plan.status;
      out.line(`  ${plan.path}  ${label}`);
    }
    for (const { specifier } of imports) {
      out.line(`  ${config.tailwind.css}  would import ${specifier}`);
    }
    if (routes?.added.length) out.line(`  ${routes.path}  would add ${routes.added.join(", ")}`);
    if (plugins?.added.length)
      out.line(`  ${plugins.path}  would add ${plugins.added.join(", ")} to its plugins`);
    if (packages.size > 0) out.line(`  npm packages: ${[...packages].join(", ")}`);
    return {
      dryRun: true,
      ...result(plans, [...packages], { routes, plugins }),
      ...(imports.length > 0
        ? { css: { path: config.tailwind.css, imports: imports.map((i) => i.specifier) } }
        : {}),
    };
  }

  await settlePages(ctx, plans, options.prefer);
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

  const { setup } = options;
  if (setup && unresolved(plans) > 0) {
    throw setup.onConflict(plans.filter((plan) => openConflicts(plan) > 0).map((p) => p.path));
  }

  // Whatever goes wrong from here on, a full disk or a folder that can't be written to, the
  // project gets its files back.
  const hadBackups = await stat(path.join(cwd, ".kolam")).then(Boolean, () => false);
  const undoFiles = await remember(cwd, [
    ...plans.map((plan) => plan.path),
    ...(routes ? [routes.path] : []),
    ...(plugins ? [plugins.path] : []),
    ...(setup?.files ?? []),
    ...(setup ? packageFiles : []),
    config.tailwind.css,
    lockFile,
  ]);
  let backup: string | undefined;
  const undo = async () => {
    await undoFiles();
    const left = hadBackups ? backup : ".kolam";
    if (left) await rm(path.join(cwd, left), { recursive: true, force: true });
  };
  let committed: CommitResult;
  // A preset whose files were written is imported by the project's CSS file, once.
  let toImport: typeof imports = [];
  // A template that waits for a choice gets its routes and plugins with its files, once it is made.
  const waiting = new Set(plans.filter((p) => openConflicts(p) > 0).map((p) => p.entry));
  const ready = <Plan extends { entries: Resolved[] }>(plan: Plan | undefined) =>
    plan?.entries.some((entry) => waiting.has(entry)) ? undefined : plan;
  const own: OwnFiles = { routes: ready(routes), plugins: ready(plugins) };
  const newOwn = [own.routes, own.plugins].flatMap((plan) =>
    plan?.content === undefined ? [] : [{ ...plan, content: plan.content }],
  );
  const pathsOf = (status: string) =>
    newOwn.filter((plan) => plan.status === status).map((plan) => plan.path);
  try {
    await setup?.write();
    committed = await commitInstall(ctx, lock, plans, configFor, {
      modified: [
        ...(options.extraModified ?? []),
        ...(imports.length > 0 && !options.extraModified?.includes(config.tailwind.css)
          ? [config.tailwind.css]
          : []),
        ...pathsOf("merged"),
      ],
      created: pathsOf("written"),
    });
    backup = committed.backup;
    const complete = new Set(committed.complete);
    toImport = imports.filter(({ entry }) => complete.has(entry));
    if (toImport.length > 0) {
      const cssFile = path.join(cwd, config.tailwind.css);
      let css = await readFile(cssFile, "utf8");
      for (const { specifier } of toImport) css = addImport(css, specifier);
      await writeFile(cssFile, css);
    }
    for (const plan of newOwn) {
      await mkdir(path.join(cwd, path.dirname(plan.path)), { recursive: true });
      await writeFile(path.join(cwd, plan.path), plan.content);
    }
  } catch (error) {
    await undo();
    throw error;
  }
  const written = new Set(committed.complete);
  options.report(plans, written);
  if (!options.leavePackages) reportPages(ctx, plans, own);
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
  const replaced = committed.written.filter((p) => p.yours).length;
  if (committed.backup && !options.leavePackages && replaced + pathsOf("merged").length > 0) {
    out.line(`Your file is backed up to ${committed.backup}`);
  }

  // An effect runs once it is passed to ThemeProvider: each one asked for says how.
  const effects = resolved
    .filter((entry) => entry.requested && entry.item.kind === "effect" && written.has(entry))
    .map((entry) => ({ name: entry.source.id, next: passToThemeProvider(entry.item.name) }));
  for (const effect of effects) out.line(effect.next);

  const left = unresolved(plans);
  const summary = {
    ...result(plans, [...packages], own, committed.backup),
    ...(toImport.length > 0
      ? { css: { path: config.tailwind.css, imports: toImport.map((i) => i.specifier) } }
      : {}),
    ...(effects.length > 0 ? { effects } : {}),
  };
  if (left > 0) throw unresolvedError(left, summary);

  if (options.leavePackages) return summary;
  const manager = options.packageManager ?? project.packageManager;
  const install = () => installPackages(cwd, manager, [...packages]);
  const { result: done, stopped } = setup
    ? await uninterrupted(install)
    : { result: await install(), stopped: false };
  if (!done || stopped) {
    if (setup) {
      await undo();
      if (stopped) throw new Cancelled();
      throw new KolamError(
        "E_VALIDATION",
        "Installing npm packages failed, so every file was put back. Check your connection and run the command again.",
      );
    }
    throw new KolamError(
      "E_VALIDATION",
      `Installing npm packages failed. Your files are written; run: ${addCommand(manager, [...packages]).join(" ")}`,
    );
  }
  return summary;
}
