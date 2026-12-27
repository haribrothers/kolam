import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";

interface Tsconfig {
  extends?: string | string[];
  compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
  references?: { path: string }[];
}

async function readTsconfig(file: string): Promise<Tsconfig | null> {
  let text: string;
  try {
    text = await readFile(file, "utf8");
  } catch {
    return null;
  }
  return JSON.parse(stripJsonComments(text)) as Tsconfig;
}

/**
 * `compilerOptions.paths` from the project's tsconfig.json, or {} when there is none. The config it
 * `extends` counts when it has no paths itself, as TypeScript reads them. A Vite app's
 * tsconfig.json often only points to others (`references`): the first of those with paths counts.
 */
export async function readTsconfigPaths(folder: string): Promise<Record<string, string[]>> {
  // A config found in a package has its real path, so the project is compared by its own.
  const projectDir = await realpath(folder).catch(() => folder);
  const root = path.join(projectDir, "tsconfig.json");
  const own = await pathsOf(projectDir, root);
  if (own) return own;
  for (const reference of (await readTsconfig(root))?.references ?? []) {
    const target = path.resolve(projectDir, reference.path);
    const file = target.endsWith(".json") ? target : path.join(target, "tsconfig.json");
    const paths = await pathsOf(projectDir, file);
    if (paths) return paths;
  }
  return {};
}

/** A config's paths from the project folder, its own or those of the configs it extends. */
async function pathsOf(
  projectDir: string,
  file: string,
  seen: readonly string[] = [],
): Promise<Record<string, string[]> | undefined> {
  if (seen.includes(file)) return undefined;
  const config = await readTsconfig(file);
  if (!config) return undefined;
  const { baseUrl, paths } = config.compilerOptions ?? {};
  if (paths && Object.keys(paths).length > 0) {
    // The paths start at the config they are written in.
    const base = path.resolve(path.dirname(file), baseUrl ?? ".");
    const fromProject = (target: string) =>
      path.relative(projectDir, path.resolve(base, target)).split(path.sep).join("/");
    return Object.fromEntries(
      Object.entries(paths).map(([pattern, targets]) => [pattern, targets.map(fromProject)]),
    );
  }
  // The last config in the list wins, as it does for TypeScript.
  for (const parent of [config.extends ?? []].flat().reverse()) {
    const found = extendedFile(file, parent);
    const inherited = found && (await pathsOf(projectDir, found, [...seen, file]));
    if (inherited) return inherited;
  }
  return undefined;
}

/** The file an `extends` leads to: beside the config, or in an npm package. */
function extendedFile(from: string, parent: string): string | undefined {
  if (/^\.{0,2}\//.test(parent)) {
    const file = path.resolve(path.dirname(from), parent);
    return file.endsWith(".json") ? file : `${file}.json`;
  }
  const { resolve } = createRequire(from);
  // A name without an ending could lead to the package's code, so its configs are tried by name.
  const names = parent.endsWith(".json") ? [parent] : [`${parent}.json`, `${parent}/tsconfig.json`];
  for (const name of names) {
    try {
      return resolve(name);
    } catch {}
  }
  return undefined;
}

/**
 * Turns an import alias such as `@/components/ui` into a folder relative to the project, using
 * the tsconfig paths. An alias no path matches is taken as a folder relative to the project.
 */
export function aliasToDirectory(alias: string, paths: Record<string, string[]>): string {
  for (const [pattern, targets] of Object.entries(paths)) {
    const target = targets[0];
    if (!target) continue;
    // A target of `*` is the project root (`"@/*": ["./*"]` after joining with baseUrl).
    if (pattern.endsWith("/*") && (target === "*" || target.endsWith("/*"))) {
      const prefix = pattern.slice(0, -1);
      if (alias.startsWith(prefix))
        return path.posix.normalize(target.slice(0, -1) + alias.slice(prefix.length));
      if (`${alias}/` === prefix) return path.posix.normalize(target.slice(0, -2) || ".");
    } else if (pattern === alias) {
      return path.posix.normalize(target);
    }
  }
  return path.posix.normalize(alias);
}

/** Removes // and /* *\/ comments and trailing commas outside strings, so JSONC parses as JSON. */
export function stripJsonComments(text: string): string {
  let out = "";
  let inString = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const next = text[i + 1];
    if (inString) {
      out += char;
      if (char === "\\") {
        out += next ?? "";
        i++;
      } else if (char === '"') {
        inString = false;
      }
      continue;
    }
    if (char === '"') {
      inString = true;
      out += char;
    } else if (char === "/" && next === "/") {
      while (i < text.length && text[i] !== "\n") i++;
      out += "\n";
    } else if (char === "/" && next === "*") {
      i += 2;
      while (i < text.length && !(text[i] === "*" && text[i + 1] === "/")) i++;
      i++;
    } else {
      out += char;
    }
  }
  return out.replace(/,(\s*[}\]])/g, "$1");
}
