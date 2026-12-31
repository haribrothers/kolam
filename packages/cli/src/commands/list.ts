import { readFile } from "node:fs/promises";
import path from "node:path";
import { integrity } from "@kolamui/registry";
import { kolamLock } from "@kolamui/schema";
import semver from "semver";
import type { Context } from "../context";
import { lockFile, requireConfig } from "../project/config";
import { fetchIndex, registriesOf } from "../registry-index";
import { skillItemName } from "./skill";

/** `kolam list`: what is installed, with versions, sources, local edits and newer versions. */
export async function list(ctx: Context): Promise<unknown> {
  const { cwd, out } = ctx;
  const { config } = await requireConfig(cwd);
  let raw: string;
  try {
    raw = await readFile(path.join(cwd, lockFile), "utf8");
  } catch {
    if (!out.json) out.line("No Kolam items installed yet. Add one: npx kolamui add button");
    return { items: [] };
  }
  const lock = kolamLock.parse(JSON.parse(raw));

  const latest = new Map<string, string>();
  for (const registry of registriesOf(ctx, config)) {
    if (!Object.values(lock.items).some((item) => item.registry === registry.name)) continue;
    const result = await fetchIndex(ctx, registry);
    if (!result.ok) {
      out.warn(`Couldn’t reach the registry at ${registry.config.baseUrl}.`);
      continue;
    }
    for (const entry of result.index.items) {
      latest.set(
        registry.name === "kolam" ? entry.name : `${registry.name}/${entry.name}`,
        entry.version,
      );
    }
  }

  const items = [];
  for (const [id, locked] of Object.entries(lock.items)) {
    let edited = false;
    let missing = false;
    for (const [file, hash] of Object.entries(locked.files)) {
      try {
        if (integrity(await readFile(path.join(cwd, file))) !== hash) edited = true;
      } catch {
        missing = true;
      }
    }
    // The agent skill comes with the CLI, not from the registry, and has its version.
    const newer = id === skillItemName ? undefined : latest.get(id);
    const parts = [`${id} ${locked.version}`, locked.registry, locked.status ?? "stable"];
    if (missing) parts.push("missing");
    else if (edited) parts.push(out.json ? "edited" : out.bold("edited"));
    let line = parts.join(" · ");
    if (
      newer &&
      semver.valid(newer) &&
      semver.valid(locked.version) &&
      semver.gt(newer, locked.version)
    )
      line += ` → ${newer} available`;
    if (!out.json) out.line(line);
    if (missing && !out.json)
      out.warn(`A file of ${id} is missing. Put it back with npx kolamui add ${id}`);
    items.push({
      name: id,
      registry: locked.registry,
      version: locked.version,
      latest: newer ?? null,
      status: locked.status ?? "stable",
      edited,
    });
  }
  return { items };
}
