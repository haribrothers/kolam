import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { integrity, KolamError } from "@kolamui/registry";
import type { Context } from "../context";
import type { Resolved } from "../install";
import { readLock, requireConfig } from "../project/config";
import { loadItem, sourceFor } from "../resolve";
import { runInstall } from "../run-install";

export interface MigrateOptions {
  to?: string;
}

async function callSites(root: string, pattern: RegExp): Promise<string[]> {
  const found: string[] = [];
  const walk = async (dir: string): Promise<void> => {
    let entries: import("node:fs").Dirent[];
    try {
      entries = await readdir(path.join(root, dir), { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const relative = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) await walk(relative);
      else if (
        /\.[jt]sx$/.test(entry.name) &&
        pattern.test(await readFile(path.join(root, relative), "utf8"))
      )
        found.push(relative);
    }
  };
  for (const dir of ["src", "app", "components", "pages"]) await walk(dir);
  return found;
}

/**
 * `kolam migrate primitives --to radix|base-ui`: rewrites unedited installed core items to the
 * other primitives at the same version, skips edited ones, keeps items with no variant for the
 * target, and sets kolam.json primitives. kolam restore undoes it.
 */
export async function migratePrimitives(ctx: Context, options: MigrateOptions): Promise<unknown> {
  const { cwd, out } = ctx;
  const to = options.to;
  if (to !== "radix" && to !== "base-ui") {
    throw new KolamError("E_VALIDATION", "Pass --to radix or --to base-ui.", {
      fields: [{ path: "to", message: "radix or base-ui" }],
    });
  }
  const { raw, config } = await requireConfig(cwd);
  const lock = await readLock(cwd);
  const target = { ...config, primitives: to as "radix" | "base-ui" };
  const name = to === "radix" ? "Radix" : "Base UI";

  const skipped: string[] = [];
  const kept: string[] = [];
  const resolved: Resolved[] = [];
  for (const [id, locked] of Object.entries(lock.items)) {
    if (locked.registry !== "kolam" || !locked.primitives) continue;
    let edited = false;
    for (const [file, hash] of Object.entries(locked.files)) {
      try {
        if (integrity(await readFile(path.join(cwd, file))) !== hash) edited = true;
      } catch {
        edited = true;
      }
    }
    if (edited) {
      skipped.push(...Object.keys(locked.files));
      continue;
    }
    const source = sourceFor(id, ctx, config);
    const item = await loadItem(ctx, source, { version: locked.version });
    if (!item.primitives?.includes(to)) {
      kept.push(id);
      continue;
    }
    resolved.push({ source, item, requested: true });
  }

  for (const id of kept)
    out.warn(`${id} has no ${name} version. Kept on ${to === "radix" ? "Base UI" : "Radix"}.`);
  if (skipped.length > 0) {
    out.warn(
      `${skipped.length} ${skipped.length === 1 ? "component has" : "components have"} local changes and were skipped:`,
    );
    for (const file of skipped) out.line(`  ${file}`);
  }

  const result = await runInstall(ctx, config, lock, resolved, {
    configFor: () => target,
    extraModified: ["kolam.json"],
    report: () => {},
  });
  await writeFile(
    path.join(cwd, "kolam.json"),
    `${JSON.stringify({ ...raw, primitives: to }, null, 2)}\n`,
  );
  if (!out.json) {
    out.ok(
      `Rewrote ${resolved.length} ${resolved.length === 1 ? "component" : "components"} to ${name}`,
    );
    out.line(`Updated kolam.json → "primitives": "${to}"`);
    const pattern = to === "radix" ? /\brender=\{/ : /\basChild\b/;
    // Kolam's own files are written for both, so only the project's and the edited ones count.
    const own = new Set<string>();
    for (const { files } of Object.values((await readLock(cwd)).items)) {
      for (const [file, hash] of Object.entries(files)) {
        const content = await readFile(path.join(cwd, file)).catch(() => null);
        if (content && integrity(content) === hash) own.add(file);
      }
    }
    const sites = (await callSites(cwd, pattern)).filter((file) => !own.has(file));
    if (sites.length > 0) {
      out.warn(
        `These files pass ${to === "radix" ? "render" : "asChild"}, which ${name} spells ${to === "radix" ? "asChild" : "render"}; change them by hand: ${sites.join(", ")}`,
      );
    }
  }
  return {
    primitives: to,
    rewritten: resolved.map((r) => r.source.id),
    skipped,
    kept,
    install: result,
  };
}
