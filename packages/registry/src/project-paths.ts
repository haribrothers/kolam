import { readFile } from "node:fs/promises";
import path from "node:path";

interface Tsconfig {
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
 * `compilerOptions.paths` from the project's tsconfig.json, or {} when there is none. A Vite app's
 * tsconfig.json often only points to others (`references`): the first of those with paths counts.
 */
export async function readTsconfigPaths(projectDir: string): Promise<Record<string, string[]>> {
  const root = await readTsconfig(path.join(projectDir, "tsconfig.json"));
  if (!root) return {};
  const own = pathsOf(root, ".");
  if (Object.keys(own).length > 0) return own;
  for (const reference of root.references ?? []) {
    const file = reference.path.endsWith(".json")
      ? reference.path
      : path.posix.join(reference.path, "tsconfig.json");
    const config = await readTsconfig(path.join(projectDir, file));
    const paths = config ? pathsOf(config, path.posix.dirname(path.posix.normalize(file))) : {};
    if (Object.keys(paths).length > 0) return paths;
  }
  return {};
}

/** A config's paths, from the project folder. */
function pathsOf({ compilerOptions }: Tsconfig, folder: string): Record<string, string[]> {
  const base = path.posix.join(folder, compilerOptions?.baseUrl ?? ".");
  return Object.fromEntries(
    Object.entries(compilerOptions?.paths ?? {}).map(([pattern, targets]) => [
      pattern,
      targets.map((target) => path.posix.join(base, target)),
    ]),
  );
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
