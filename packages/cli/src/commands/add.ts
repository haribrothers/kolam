import { resolveRegistry } from "@kolamui/registry";
import type { Context } from "../context";
import { readLock, requireConfig } from "../project/config";
import { checkStatus, resolveAll } from "../resolve";
import { runInstall } from "../run-install";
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
  const resolved = await resolveAll(ctx, config, lock, refs);
  for (const entry of resolved) checkStatus(ctx, config, entry);

  return runInstall(ctx, config, lock, resolved, {
    ...options,
    report: (plans, written) => {
      if (out.json) return;
      for (const entry of resolved.filter((r) => r.requested && written.has(r))) {
        const count = plans.filter((p) => p.entry === entry).length;
        const deps = resolved.filter((r) => r.neededBy?.id === entry.source.id);
        const plus = deps.length
          ? `, plus ${deps.map((d) => `${d.source.id} (needed by ${entry.source.id} ${entry.item.version})`).join(", ")}`
          : "";
        out.ok(`${entry.source.id} — ${count} ${count === 1 ? "file" : "files"}${plus}`);
      }
    },
  });
}
