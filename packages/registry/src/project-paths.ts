import { readFile } from "node:fs/promises";
import path from "node:path";

/** `compilerOptions.paths` from the project's tsconfig.json, or {} when there is none. */
export async function readTsconfigPaths(projectDir: string): Promise<Record<string, string[]>> {
  let text: string;
  try {
    text = await readFile(path.join(projectDir, "tsconfig.json"), "utf8");
  } catch {
    return {};
  }
  const config = JSON.parse(stripJsonComments(text)) as {
    compilerOptions?: { baseUrl?: string; paths?: Record<string, string[]> };
  };
  const baseUrl = config.compilerOptions?.baseUrl ?? ".";
  const paths: Record<string, string[]> = {};
  for (const [pattern, targets] of Object.entries(config.compilerOptions?.paths ?? {})) {
    paths[pattern] = targets.map((target) => path.posix.join(baseUrl, target));
  }
  return paths;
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
