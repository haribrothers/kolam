import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { aliasToDirectory, integrity, isKolamError, readTsconfigPaths } from "@kolamui/registry";
import { findThemeBlock } from "@kolamui/tokens";
import semver from "semver";
import type { Context } from "../context";
import { configFile, parseConfig, readLock } from "../project/config";
import { fetchIndex, registriesOf } from "../registry-index";
import { skillItemName } from "./skill";
import { withNewThemeSettings } from "./theme";

export interface DoctorOptions {
  fix?: boolean;
}

async function reactApps(root: string): Promise<string[]> {
  const out: string[] = [];
  for (const dir of ["apps", "packages"]) {
    let names: string[] = [];
    try {
      names = await readdir(path.join(root, dir));
    } catch {
      continue;
    }
    for (const name of names) {
      try {
        const pkg = JSON.parse(await readFile(path.join(root, dir, name, "package.json"), "utf8"));
        if (pkg.dependencies?.react) out.push(`${dir}/${name}`);
      } catch {
        // not a package
      }
    }
  }
  return out;
}

/**
 * `kolam doctor`: checks kolam.json, the aliases, the theme block and the installed items, and
 * lists updates. ✔ and ! lines exit 0, any ✖ exits 1 (--strict: ! too). Changes nothing unless
 * --fix, which only adds a missing kolam version.
 */
export async function doctor(ctx: Context, options: DoctorOptions): Promise<unknown> {
  const { cwd, out } = ctx;
  const problems: string[] = [];
  const fail = (text: string) => {
    problems.push(text);
    out.fail(text);
  };

  let pkg: {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  } | null = null;
  try {
    pkg = JSON.parse(await readFile(path.join(cwd, "package.json"), "utf8"));
  } catch {
    pkg = null;
  }
  if (!pkg?.dependencies?.react && !pkg?.devDependencies?.react) {
    const apps = await reactApps(cwd);
    fail(
      apps.length > 0
        ? `No React app here. Run kolam doctor --cwd ${apps[0]} (the folder of your app).`
        : "No React app here. Run kolam in your app's folder, or pass --cwd.",
    );
  }

  let text: string;
  try {
    text = await readFile(path.join(cwd, configFile), "utf8");
  } catch {
    fail("There's no kolam.json. Set the project up with npx kolamui init.");
    if (problems.length > 0) process.exitCode = 1;
    return { ok: false, problems };
  }
  let raw: Record<string, unknown>;
  let config: ReturnType<typeof parseConfig>;
  try {
    raw = JSON.parse(text);
    config = parseConfig(raw);
    out.ok("kolam.json matches the schema");
  } catch (error) {
    fail(isKolamError(error) ? error.message : "kolam.json isn't valid JSON.");
    process.exitCode = 1;
    return { ok: false, problems };
  }

  if (typeof raw.kolam !== "string") {
    if (options.fix) {
      await writeFile(
        path.join(cwd, configFile),
        `${JSON.stringify({ ...raw, kolam: ctx.version }, null, 2)}\n`,
      );
      out.ok(`Added "kolam": "${ctx.version}" to kolam.json`);
    } else {
      out.warn("kolam.json has no kolam version. Run npx kolamui doctor --fix to add it.");
    }
  } else if (semver.valid(raw.kolam) && semver.valid(ctx.version)) {
    const written = semver.parse(raw.kolam);
    const running = semver.parse(ctx.version);
    if (
      written &&
      running &&
      (running.major > written.major || running.minor - written.minor >= 2)
    ) {
      out.warn(
        `kolam.json was written by kolam ${raw.kolam}; you are running ${ctx.version}. Run npx kolamui update to refresh your items.`,
      );
    }
  }

  // Aliases resolve through tsconfig paths, or are relative folders.
  const paths = await readTsconfigPaths(cwd);
  const unmatched = Object.entries(config.aliases).filter(([key, alias]) => {
    if (key === "public" || alias.startsWith(".")) return false;
    return aliasToDirectory(alias, paths) === path.posix.normalize(alias);
  });
  if (unmatched.length === 0) out.ok("aliases match tsconfig.json paths");
  else
    for (const [key, alias] of unmatched)
      out.warn(`aliases.${key} (${alias}) has no matching path in tsconfig.json`);

  try {
    const css = await readFile(path.join(cwd, config.tailwind.css), "utf8");
    if (!findThemeBlock(css) && !config.theme.startsWith("local:")) {
      out.warn(
        `The theme block is missing from ${config.tailwind.css}. Put it back with npx kolamui theme add ${config.theme}`,
      );
    }
    const { added } = withNewThemeSettings(css, raw);
    if (added.length > 0) {
      out.warn(
        `The theme block in ${config.tailwind.css} lacks ${added.length} newer theme ${added.length === 1 ? "setting" : "settings"}. Add ${added.length === 1 ? "it" : "them"} with npx kolamui update; your edits stay.`,
      );
    }
  } catch {
    fail(`${config.tailwind.css} (tailwind.css in kolam.json) doesn't exist.`);
  }

  // Installed items against each registry's index.
  const lock = await readLock(cwd);
  const latest = new Map<string, string>();
  for (const registry of registriesOf(ctx, config)) {
    if (
      registry.name !== "kolam" ||
      Object.entries(lock.items).some(([id, i]) => i.registry === "kolam" && id !== skillItemName)
    ) {
      const result = await fetchIndex(ctx, registry);
      if (result.ok) {
        for (const entry of result.index.items) {
          latest.set(
            registry.name === "kolam" ? entry.name : `${registry.name}/${entry.name}`,
            entry.version,
          );
        }
      } else if (result.status === 401 && registry.name !== "kolam") {
        const variable = `${registry.name.slice(1).toUpperCase().replace(/-/g, "_")}_TOKEN`;
        fail(`registries.${registry.name} returned 401 → add a headers entry with \${${variable}}`);
      } else {
        out.warn(`Couldn’t reach the registry at ${registry.config.baseUrl}.`);
      }
    }
  }
  // The agent skill isn't a component; it updates with `kolam update skill`.
  const ids = Object.keys(lock.items).filter((id) => id !== skillItemName);
  let current = 0;
  const notes: string[] = [];
  for (const id of ids) {
    const locked = lock.items[id];
    if (!locked) continue;
    const newer = latest.get(id);
    let edited = false;
    for (const [file, hash] of Object.entries(locked.files)) {
      try {
        if (integrity(await readFile(path.join(cwd, file))) !== hash) edited = true;
      } catch {
        edited = true;
      }
    }
    if (!newer || !semver.valid(newer) || !semver.gt(newer, locked.version)) {
      current++;
      continue;
    }
    notes.push(
      edited
        ? `${id} has local edits and ${newer} is available → npx kolamui add ${id}`
        : `${id} ${locked.version} → ${newer} → npx kolamui add ${id}`,
    );
  }
  if (ids.length > 0)
    out.ok(
      `${ids.length} ${ids.length === 1 ? "component" : "components"} installed, ${current} up to date`,
    );
  for (const note of notes) out.warn(note);
  const fromStaging = Object.values(lock.items).filter((i) => i.source).length;
  if (fromStaging > 0 && !ctx.options.registry && !ctx.env.KOLAM_REGISTRY_URL) {
    out.warn(
      `${fromStaging} ${fromStaging === 1 ? "item came" : "items came"} from the staging registry`,
    );
  }

  if (problems.length > 0) process.exitCode = 1;
  return { ok: problems.length === 0, problems, installed: ids.length, upToDate: current };
}
