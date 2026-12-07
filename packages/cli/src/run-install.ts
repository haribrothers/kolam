import { readFile } from "node:fs/promises";
import path from "node:path";
import { confirm, isCancel } from "@clack/prompts";
import { KolamError, selectPackages } from "@kolamui/registry";
import type { KolamJson, KolamLock } from "@kolamui/schema";
import type { Context } from "./context";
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
    const wanted = selectPackages(entry.item, configFor(entry)).filter((name) => !present(name));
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
    if (packages.size > 0) out.line(`  npm packages: ${[...packages].join(", ")}`);
    return { dryRun: true, ...result(plans, [...packages]) };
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

  const committed = await commitInstall(ctx, lock, plans, configFor, options.extraModified);
  const written = new Set(committed.complete);
  options.report(plans, written);
  if (committed.backup && plans.some((p) => p.yours && committed.written.includes(p))) {
    out.line(`Your file is backed up to ${committed.backup}`);
  }

  const left = unresolved(plans);
  const summary = result(plans, [...packages], committed.backup);
  if (left > 0) throw unresolvedError(left, summary);

  if (!(await installPackages(cwd, project.packageManager, [...packages]))) {
    throw new KolamError(
      "E_VALIDATION",
      `Installing npm packages failed. Your files are written; run: ${addCommand(project.packageManager, [...packages]).join(" ")}`,
    );
  }
  return summary;
}
