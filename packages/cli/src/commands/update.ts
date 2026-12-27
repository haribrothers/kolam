import { resolveRegistry } from "@kolamui/registry";
import semver from "semver";
import type { Context } from "../context";
import type { FilePlan, Resolved } from "../install";
import { readLock, requireConfig } from "../project/config";
import { checkStatus, resolveAll } from "../resolve";
import { runInstall } from "../run-install";
import { newerItems, type PinNote, printPinNotes } from "./diff";
import { skillItemName, updateSkill } from "./skill";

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

/** `kolam update`: takes the newest version of installed items with the same merge as add. */
export async function update(
  ctx: Context,
  options: UpdateOptions,
  names: string[],
): Promise<unknown> {
  if (names.length === 1 && names[0] === skillItemName) return updateSkill(ctx, options);
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  const lock = await readLock(cwd);
  if (ctx.options.registry ?? ctx.env.KOLAM_REGISTRY_URL) {
    out.warn(
      `Using the registry at ${resolveRegistry({ url: ctx.options.registry, env: ctx.env }).baseUrl}`,
    );
  }
  const notes: PinNote[] = [];
  const newer = await newerItems(ctx, config, lock, names, notes);
  printPinNotes(ctx, notes, "update");
  if (newer.length === 0) {
    if (!out.json && notes.length === 0) out.line("All installed items are up to date.");
    return { items: [] };
  }
  const resolved = await resolveAll(
    ctx,
    config,
    lock,
    newer.map((n) => n.id),
  );
  for (const entry of resolved) checkStatus(ctx, config, entry);

  return runInstall(ctx, config, lock, resolved, {
    ...options,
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
}
