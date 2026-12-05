import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { aliasToDirectory, findRawValues, KolamError, readTsconfigPaths } from "@kolamui/registry";
import type { KolamLock } from "@kolamui/schema";

export interface AuditIssue {
  file: string;
  line: number;
  column: number;
  kind: "raw-colour" | "raw-radius" | "raw-duration" | "missing-label";
  text: string;
  message: string;
}

export interface UnusedItem {
  name: string;
  files: string[];
  message: string;
}

export interface AuditResult {
  issues: AuditIssue[];
  unused: UnusedItem[];
  scanned: number;
}

const sourceFile = /\.(?:[cm]?[jt]sx?)$/;
const skippedFolders = new Set([
  "node_modules",
  "dist",
  "build",
  "out",
  "coverage",
  "public",
  "storybook-static",
]);
const maxFiles = 5000;

/** Source files under `dir`, relative to `root` with forward slashes; dot folders are skipped. */
async function sourceFiles(root: string, dir: string, found: string[] = []): Promise<string[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return found;
  }
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (found.length >= maxFiles) break;
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skippedFolders.has(entry.name)) await sourceFiles(root, full, found);
    } else if (entry.isFile() && sourceFile.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      found.push(path.relative(root, full).split(path.sep).join("/"));
    }
  }
  return found;
}

/** The end of a JSX opening tag that starts at `from`, skipping `>` inside braces and strings. */
function tagEnd(source: string, from: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = from; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char === "{") depth++;
    else if (char === "}") depth--;
    else if (char === ">" && depth === 0) return i;
  }
  return -1;
}

const lineAt = (source: string, index: number) => source.slice(0, index).split("\n").length;
const columnAt = (source: string, index: number) => index - source.lastIndexOf("\n", index - 1);

/**
 * Buttons that show only an icon and have no accessible name: no `aria-label`, `aria-labelledby`
 * or `title`, and no text inside (screen-reader-only text counts as text). A button whose content
 * is an expression is skipped, since it may well be text.
 */
export function findUnlabelledButtons(source: string): { line: number; column: number }[] {
  const found: { line: number; column: number }[] = [];
  const opening = /<(button|Button|IconButton)(?=[\s/>])/g;
  for (const match of source.matchAll(opening)) {
    const start = match.index ?? 0;
    const tag = match[1] as string;
    const end = tagEnd(source, start + match[0].length);
    if (end === -1) continue;
    const attributes = source.slice(start + match[0].length, end);
    if (/\b(?:aria-label|aria-labelledby|title)\s*=/.test(attributes)) continue;
    if (/\{\s*\.\.\./.test(attributes)) continue;
    const selfClosing = attributes.trimEnd().endsWith("/");
    let content = "";
    if (!selfClosing) {
      const close = source.indexOf(`</${tag}>`, end);
      if (close === -1) continue;
      content = source.slice(end + 1, close);
    }
    const isIconSize = /\bsize\s*=\s*["']icon/.test(attributes);
    if (/\{(?!\s*\/\*)/.test(content)) continue;
    const text = content
      .replace(/<[^>]*\/>/g, " ")
      .replace(/<\/?[A-Za-z][^>]*>/g, " ")
      .trim();
    const hasIcon = /<[A-Za-z]/.test(content) || isIconSize;
    if (text === "" && (hasIcon || selfClosing)) {
      found.push({ line: lineAt(source, start), column: columnAt(source, start) });
    }
  }
  return found;
}

const kindOf = {
  colour: "raw-colour",
  radius: "raw-radius",
  duration: "raw-duration",
} as const;

const advice = {
  colour: "Use a colour token class such as bg-surface or text-accent instead.",
  radius: "Use a radius token class such as rounded-control instead.",
  duration: "Use a motion token instead of a fixed duration.",
} as const;

/** Import specifiers in a source file: `from "…"`, `import "…"` and `import("…")`. */
function importsOf(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(
    /(?:\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])([^"'\n]+)\1/g,
  )) {
    found.push(match[2] as string);
  }
  return found;
}

const withoutExtension = (file: string) =>
  file.replace(/\.(?:[cm]?[jt]sx?)$/, "").replace(/\/index$/, "");

/**
 * Checks the project for raw colours, radii and durations where tokens belong, icon buttons
 * without a label, and installed items that no file imports. `scope` limits the first two checks
 * to a folder or file; it must stay inside the project. Never writes anything.
 */
export async function auditProject(
  root: string,
  lock: KolamLock,
  scope?: string,
): Promise<AuditResult> {
  const target = path.resolve(root, scope ?? ".");
  const relative = path.relative(root, target);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new KolamError(
      "E_VALIDATION",
      `${scope} is outside the project. Pick a folder inside it.`,
      {
        fields: [{ path: "path", message: "Use a path inside the project." }],
      },
    );
  }
  const all = await sourceFiles(root, root);
  let scoped = all;
  if (relative !== "") {
    const info = await stat(target).catch(() => null);
    if (!info) throw new KolamError("E_NOT_FOUND", `There's no ${scope} in this project.`);
    const prefix = relative.split(path.sep).join("/");
    scoped = info.isDirectory()
      ? all.filter((file) => file.startsWith(`${prefix}/`))
      : all.filter((file) => file === prefix);
  }

  const contents = new Map<string, string>();
  const read = async (file: string) => {
    let text = contents.get(file);
    if (text === undefined) {
      text = await readFile(path.join(root, file), "utf8").catch(() => "");
      contents.set(file, text);
    }
    return text;
  };

  const issues: AuditIssue[] = [];
  for (const file of scoped) {
    const source = await read(file);
    for (const raw of findRawValues(source)) {
      issues.push({
        file,
        line: raw.line,
        column: raw.column,
        kind: kindOf[raw.kind],
        text: raw.text,
        message: `Raw ${raw.kind} ${raw.text}. ${advice[raw.kind]}`,
      });
    }
    if (/\.[jt]sx$/.test(file)) {
      for (const at of findUnlabelledButtons(source)) {
        issues.push({
          file,
          ...at,
          kind: "missing-label",
          text: source.split("\n")[at.line - 1]?.trim() ?? "",
          message: "This icon button has no label. Add aria-label so screen readers can name it.",
        });
      }
    }
  }

  // Which project modules are imported anywhere, resolved through the tsconfig paths.
  const paths = await readTsconfigPaths(root);
  const imported = new Map<string, Set<string>>();
  for (const file of all) {
    for (const specifier of importsOf(await read(file))) {
      let module: string | null = null;
      if (specifier.startsWith(".")) {
        module = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
      } else {
        const resolved = aliasToDirectory(specifier, paths);
        if (resolved !== path.posix.normalize(specifier) || specifier.startsWith("@/")) {
          module = resolved.replace(/^\.\//, "");
        }
      }
      if (!module) continue;
      const key = withoutExtension(module);
      const importers = imported.get(key) ?? new Set<string>();
      importers.add(file);
      imported.set(key, importers);
    }
  }

  const unused: UnusedItem[] = [];
  for (const [name, locked] of Object.entries(lock.items)) {
    const files = Object.keys(locked.files).filter((file) => sourceFile.test(file));
    if (files.length === 0) continue;
    const own = new Set(files);
    const used = files.some((file) =>
      [...(imported.get(withoutExtension(file)) ?? [])].some((importer) => !own.has(importer)),
    );
    if (!used) {
      unused.push({
        name,
        files,
        message: `No file imports ${name}. Remove it with npx kolamui remove ${name} if you don't need it.`,
      });
    }
  }

  issues.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column);
  return { issues, unused, scanned: scoped.length };
}
