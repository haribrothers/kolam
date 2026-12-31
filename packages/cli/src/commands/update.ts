import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { resolveRegistry } from "@kolamui/registry";
import semver from "semver";
import type { Context } from "../context";
import type { FilePlan, Resolved } from "../install";
import { createBackup } from "../project/backup";
import { configFile, readLock, requireConfig } from "../project/config";
import { checkStatus, resolveAll } from "../resolve";
import { runInstall } from "../run-install";
import { newerItems, type PinNote, printPinNotes } from "./diff";
import { skillItemName, updateSkill } from "./skill";
import { withNewThemeSettings } from "./theme";

export interface UpdateOptions {
  prefer?: "yours" | "registry";
  allowPackages?: boolean;
  tui?: boolean;
}

function keptNote(plan: FilePlan): string {
  const mine = (plan.hunks ?? []).filter((h) => h.kind === "yours");
  if (mine.length === 0) return "";
  const labels = [...new Set(mine.map((h) => h.label).filter((l) => !l.startsWith("Lines ")))];
  return labels.length === 1 ? ` Your ${labels[0]} is kept.` : " Your edits are kept.";
}

/** What an update changes besides the items: the theme block and the version in kolam.json. */
async function projectChanges(
  ctx: Context,
  raw: Record<string, unknown>,
  cssPath: string,
  everything: boolean,
) {
  const css = await readFile(path.join(ctx.cwd, cssPath), "utf8").catch(() => null);
  const settings = css === null ? [] : withNewThemeSettings(css, raw).added;
  const written = raw.kolam;
  // Updating one item leaves the others at the version that kolam.json names.
  const version =
    everything &&
    typeof written === "string" &&
    semver.valid(written) &&
    semver.lt(written, ctx.version);
  const files = [...(settings.length > 0 ? [cssPath] : []), ...(version ? [configFile] : [])];
  const write = async () => {
    if (settings.length > 0) {
      // Read again: the items' own imports may have been added to it.
      const file = path.join(ctx.cwd, cssPath);
      await writeFile(file, withNewThemeSettings(await readFile(file, "utf8"), raw).css);
      ctx.out.ok(
        `Added ${settings.length} new theme ${settings.length === 1 ? "setting" : "settings"} to ${cssPath}`,
      );
    }
    if (version) {
      await writeFile(
        path.join(ctx.cwd, configFile),
        `${JSON.stringify({ ...raw, kolam: ctx.version }, null, 2)}\n`,
      );
    }
  };
  return { files, settings, write };
}

/** `kolam update`: takes the newest version of installed items with the same merge as add. */
export async function update(
  ctx: Context,
  options: UpdateOptions,
  names: string[],
): Promise<unknown> {
  if (names.length === 1 && names[0] === skillItemName) return updateSkill(ctx, options);
  const { cwd, out } = ctx;
  const { raw, config } = await requireConfig(cwd);
  const lock = await readLock(cwd);
  if (ctx.options.registry ?? ctx.env.KOLAM_REGISTRY_URL) {
    out.warn(
      `Using the registry at ${resolveRegistry({ url: ctx.options.registry, env: ctx.env }).baseUrl}`,
    );
  }
  const notes: PinNote[] = [];
  const newer = await newerItems(ctx, config, lock, names, notes);
  printPinNotes(ctx, notes, "update");
  const project = await projectChanges(ctx, raw, config.tailwind.css, names.length === 0);
  const theme = project.settings.length > 0 ? { theme: { added: project.settings } } : {};
  if (newer.length === 0) {
    if (!out.json && notes.length === 0) out.line("All installed items are up to date.");
    if (project.files.length === 0) return { items: [] };
    const backup = await createBackup(cwd, {
      created: [],
      modified: project.files,
      deleted: [],
      lockBefore: lock,
    });
    await project.write();
    return { items: [], ...theme, backup };
  }
  const resolved = await resolveAll(
    ctx,
    config,
    lock,
    newer.map((n) => n.id),
  );
  for (const entry of resolved) checkStatus(ctx, config, entry);

  const result = await runInstall(ctx, config, lock, resolved, {
    ...options,
    extraModified: project.files,
    keepRoutes: true,
    report: (plans, written) => {
      if (out.json) return;
      const shown = new Set<Resolved>();
      for (const plan of plans) {
        if (!written.has(plan.entry) || ["unchanged", "skipped"].includes(plan.status)) continue;
        const file = plan.path.split("/").pop();
        out.ok(`Updated ${file} to ${plan.entry.item.version}.${keptNote(plan)}`);
        shown.add(plan.entry);
      }
      for (const entry of shown) {
        out.line(`Backup in .kolam/backup · undo with kolam restore ${entry.source.id}`);
      }
      // Some new versions change nothing that is installed, such as the npm packages they name.
      const same = resolved.filter((entry) => written.has(entry) && !shown.has(entry));
      if (same.length > 0) {
        const names = same.map((entry) => `${entry.source.id} ${entry.item.version}`).join(", ");
        out.ok(
          `${same.length} ${same.length === 1 ? "item has a new version" : "items have a new version"} with the same files: ${names}`,
        );
      }
      for (const entry of resolved) {
        const before = lock.items[entry.source.id]?.version;
        if (
          before &&
          semver.valid(before) &&
          entry.item.status === "stable" &&
          semver.lt(before, "1.0.0")
        ) {
          out.line(`${entry.source.id} is now stable.`);
        }
      }
    },
  });
  await project.write();
  return { ...(result as Record<string, unknown>), ...theme };
}
