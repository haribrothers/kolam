import { resolveRegistry } from "@kolamui/registry";
import type { Context } from "../context";
import type { FilePlan, Resolved } from "../install";
import { readLock, requireConfig } from "../project/config";
import { checkStatus, resolveAll } from "../resolve";
import { runInstall } from "../run-install";
import { installLookItem } from "./look";
import { alongside } from "./new-app";
import { addSkill, skillItemName } from "./skill";

export interface AddOptions {
  dryRun?: boolean;
  allowPackages?: boolean;
  prefer?: "yours" | "registry";
  tui?: boolean;
  /** `kolam add skill --ai <tools>`. */
  ai?: string;
}

/** `kolam add`: installs items and everything they use, merging with local edits. */
export async function add(ctx: Context, options: AddOptions, refs: string[]): Promise<unknown> {
  if (refs.length === 1 && refs[0] === skillItemName) return addSkill(ctx, options);
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  const lock = await readLock(cwd);

  if (ctx.options.registry ?? ctx.env.KOLAM_REGISTRY_URL) {
    out.warn(
      `Using the registry at ${resolveRegistry({ url: ctx.options.registry, env: ctx.env }).baseUrl}`,
    );
  }
  const all = await resolveAll(ctx, config, lock, refs, { newerUses: true });
  for (const entry of all) checkStatus(ctx, config, entry);
  // A look writes the look block, not files.
  const looks = all.filter((entry) => entry.item.kind === "look");
  const resolved = all.filter((entry) => entry.item.kind !== "look");
  const lookResults = [];
  for (const entry of looks) {
    if (options.dryRun) {
      out.line(`  ${config.tailwind.css}  would write the ${entry.source.id} look block`);
      continue;
    }
    const { raw } = await requireConfig(cwd);
    lookResults.push(await installLookItem(ctx, raw, config, entry));
  }
  if (resolved.length === 0) return { items: [], looks: lookResults };
  // A run that spans registries says which items came from where.
  const registries = new Set(resolved.map((entry) => entry.source.registry));
  const grouped = registries.size > 1;
  let shown: FilePlan[] = [];

  const result = (await runInstall(ctx, config, lock, resolved, {
    ...options,
    report: (plans, written) => {
      if (out.json) return;
      if (grouped) {
        shown = plans.filter((plan) => written.has(plan.entry));
        reportByRegistry(ctx, resolved, written);
        return;
      }
      for (const entry of resolved.filter((r) => r.requested && written.has(r))) {
        const count = plans.filter((p) => p.entry === entry).length;
        const deps = resolved.filter((r) => r.neededBy?.id === entry.source.id);
        if (entry.item.kind === "template") {
          const others = written.size - resolved.filter((r) => r.requested).length;
          const own = plans.filter((p) => p.entry === entry && p.status !== "skipped").length;
          out.ok(`${entry.source.id} — ${own} files${alongside(others)}`);
          continue;
        }
        const plus = deps.length
          ? `, plus ${deps.map((d) => `${d.source.id} (needed by ${entry.source.id} ${entry.item.version})`).join(", ")}`
          : "";
        out.ok(`${entry.source.id} — ${count} ${count === 1 ? "file" : "files"}${plus}`);
      }
    },
  })) as { packages?: string[]; dryRun?: boolean };

  if (grouped && !out.json && !result.dryRun) {
    if (result.packages?.length) out.ok(`Installed ${result.packages.join(", ")}`);
    const added = shown.filter((plan) => plan.status === "written").length;
    const changed = shown.filter((plan) =>
      ["fast-forward", "merged", "conflict"].includes(plan.status),
    ).length;
    out.line(
      `Done. ${added} ${added === 1 ? "file" : "files"} added${changed ? `, ${changed} updated` : ""}.`,
    );
  }
  return lookResults.length > 0 ? { ...result, looks: lookResults } : result;
}

/** One ✔ line per registry: its items, the ones asked for first. */
function reportByRegistry(ctx: Context, resolved: Resolved[], written: Set<Resolved>): void {
  const groups = new Map<string, Resolved[]>();
  const ordered = [...resolved].sort(
    (a, b) => Number(b.source.registry === "kolam") - Number(a.source.registry === "kolam"),
  );
  for (const entry of ordered) {
    if (!written.has(entry)) continue;
    const group = groups.get(entry.source.registry) ?? [];
    group.push(entry);
    groups.set(entry.source.registry, group);
  }
  for (const [registry, entries] of groups) {
    const names = [
      ...entries.filter((e) => e.requested),
      ...entries.filter((e) => !e.requested),
    ].map((e) => e.source.name);
    ctx.out.ok(`${names.join(", ")} from ${registry}`);
  }
}
