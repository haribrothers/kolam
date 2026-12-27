import path from "node:path";

/**
 * Joins a primitive implementation and its shared styles into the one file users install.
 * Import statements must end with a semicolon (the formatter guarantees it).
 */
/** Relative imports of the shared system module, from a component folder or its styles. */
const systemImport = /from\s+["'](?:\.\.\/)+system\/([\w-]+)["']/;

/** The names a system import brings in: `import { a, b } from "../../system/control"`. */
function importedNames(statement: string): string[] {
  const list = /import\s*(?:type\s+)?\{([^}]*)\}/.exec(statement)?.[1] ?? "";
  return list
    .split(",")
    .map((part) => part.trim().replace(/^type\s+/, ""))
    .filter(Boolean)
    .map((part) => {
      if (/\sas\s/.test(part)) throw new Error(`Rename "${part}" where it is used instead.`);
      return part;
    });
}

/**
 * The top-level constants, types and interfaces of a system module, exported or its own, each with
 * the comment right above it, keyed by name in source order. Constants lose their `export`; types
 * keep it, so a project can name the type an installed component's props use.
 */
function declarations(body: string): Map<string, string> {
  const lines = body.split("\n");
  const starts: { name: string; line: number; type: boolean }[] = [];
  lines.forEach((line, i) => {
    const match = /^(?:export )?(const|type|interface) (\w+)/.exec(line);
    if (match) starts.push({ name: match[2] as string, line: i, type: match[1] !== "const" });
  });
  const isComment = (line: string | undefined) =>
    line !== undefined && /^\s*(?:\/\*\*|\*|\*\/|\/\/)/.test(line);
  const found = new Map<string, string>();
  starts.forEach((start, n) => {
    let from = start.line;
    while (from > 0 && isComment(lines[from - 1])) from--;
    let to = n + 1 < starts.length ? (starts[n + 1] as { line: number }).line : lines.length;
    while (to > start.line + 1 && (lines[to - 1]?.trim() === "" || isComment(lines[to - 1]))) to--;
    const code = lines.slice(from, to).join("\n");
    found.set(start.name, start.type ? code : withoutExport(code));
  });
  return found;
}

/**
 * A constant without its `export`. The word can be what pushed its first line past the line width, so
 * a value on a line of its own, or a function's parameters, go back on the first line if they now fit.
 */
function withoutExport(code: string): string {
  const fits = (joined: string, original: string) =>
    joined.length <= lineWidth ? joined : original;
  return code
    .replace(/^export\s+/m, "")
    .replace(/^(const \w+ =)\n {2}(\S.*;)$/m, (all, name: string, value: string) =>
      fits(`${name} ${value}`, all),
    )
    .replace(
      /^(const \w+ = \()\n((?: {2}\S.*,\n)+)(\).*=>.*)$/m,
      (all, start: string, parameters: string, end: string) => {
        const list = parameters
          .trim()
          .replace(/,$/, "")
          .replace(/,\n\s*/g, ", ");
        return fits(`${start}${list}${end}`, all);
      },
    );
}

/** Code without its comments, whose words can be the same as a declaration's name. */
const withoutComments = (code: string) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** The declarations a file imports, plus any declaration they refer to, in source order. */
function pick(all: Map<string, string>, wanted: Iterable<string>, module: string): string {
  const needed = new Set<string>();
  const add = (name: string) => {
    if (needed.has(name)) return;
    const code = all.get(name);
    if (code === undefined) throw new Error(`The system module "${module}" has no "${name}".`);
    needed.add(name);
    const read = withoutComments(code);
    for (const other of all.keys()) {
      if (other !== name && new RegExp(`\\b${other}\\b`).test(read)) add(other);
    }
  };
  for (const name of wanted) add(name);
  return [...all]
    .filter(([name]) => needed.has(name))
    .map(([, code]) => code)
    .join("\n\n");
}

/**
 * Replaces imports of the shared system (`../../system/control`) with the declarations they
 * import, minus `export`, so the installed file needs nothing outside itself and carries no
 * constant it doesn't use. `system` maps module name to source.
 */
export function inlineSystem(source: string, system: Readonly<Record<string, string>>): string {
  const directive = /^\s*["']use client["'];?\s*\n/.exec(source);
  const rest = directive ? source.slice(directive[0].length) : source;
  const { imports, body } = splitImports(rest);
  const kept: string[] = [];
  const wanted = new Map<string, Set<string>>();
  for (const statement of imports) {
    const match = systemImport.exec(statement);
    if (!match) {
      kept.push(statement);
      continue;
    }
    const name = match[1] as string;
    if (system[name] === undefined) throw new Error(`Unknown system module "${name}".`);
    const names = wanted.get(name) ?? new Set<string>();
    for (const imported of importedNames(statement)) names.add(imported);
    wanted.set(name, names);
  }
  if (wanted.size === 0) return source;
  const inlined: string[] = [];
  for (const [name, names] of wanted) {
    const parsed = splitImports(system[name] as string);
    kept.push(...parsed.imports);
    inlined.push(pick(declarations(parsed.body.trim()), names, name));
  }
  const code = `${inlined.join("\n\n")}\n\n${body.trim()}\n`;
  const read = readImports(mergeImports(kept), code);
  return [
    directive ? '"use client";\n' : "",
    read.join("\n"),
    read.length > 0 ? "\n\n" : "",
    code,
  ].join("");
}

/** An import of another component folder, such as `from "../label"`. */
const itemImport = /(\bfrom\s+)(["'])\.\.\/([a-z0-9-]+)\2/g;

/**
 * An import of a lib item's module, such as `from "../../lib/recurrence/recurrence"` from a
 * component folder or `from "../recurrence/recurrence"` from another lib folder.
 */
const libImport = /(\bfrom\s+)(["'])(?:\.\.\/)+(?:lib\/)?([a-z0-9-]+)\/\3\2/g;

/** An import of one file of a lib item that is a folder, such as `from "../../lib/shop/cart"`. */
const libFolderImport = /(\bfrom\s+)(["'])(?:\.\.\/)+lib\/([a-z0-9-]+)\/(?!\3\2)([a-z0-9-]+)\2/g;

/** The same from another lib folder, which has no `lib/` in its path: `from "../shop/cart"`. */
const libSiblingImport =
  /(\bfrom\s+["'])\.\.\/(?!src\/|lib\/)(?=([a-z0-9-]+)\/(?!\2["'])[a-z0-9-]+["'])/g;

/** The folder a lib item installs into when its item.json sets `target`. */
export type LibTarget = "components" | "hooks" | "ui";

const libTargetFolders: Record<LibTarget, string> = {
  components: "@/components",
  hooks: "@/hooks",
  ui: "@/components/ui",
};

/**
 * Points imports of other items at their installed folders, which the CLI then rewrites to the
 * project's aliases: components (`../label`) at `@/components/ui/label` and lib modules
 * (`../../lib/recurrence/recurrence`) at `@/lib/recurrence`, or at the folder their `target`
 * names (`libTargets`), such as `@/components/ui/icon` for the icon item. A lib item that is a
 * folder keeps its files apart: `../../lib/shop/cart` is `@/lib/shop/cart`. Every imported item
 * must be in `uses`.
 */
export function linkItemImports(
  source: string,
  item: { name: string; uses?: string[] },
  libTargets: Readonly<Record<string, LibTarget>> = {},
): string {
  const check = (used: string, path: string) => {
    if (!item.uses?.includes(used)) {
      throw new Error(`${item.name} imports ${path}; add "${used}" to uses in its item.json.`);
    }
  };
  const folderOf = (used: string) => {
    const target = libTargets[used];
    return target ? libTargetFolders[target] : "@/lib";
  };
  return source
    .replace(libImport, (match, keyword: string, quote: string, used: string) => {
      check(used, match.slice(keyword.length + 1, -1));
      return `${keyword}${quote}${folderOf(used)}/${used}${quote}`;
    })
    .replace(
      libFolderImport,
      (match, keyword: string, quote: string, used: string, file: string) => {
        check(used, match.slice(keyword.length + 1, -1));
        return `${keyword}${quote}${folderOf(used)}/${used}/${file}${quote}`;
      },
    )
    .replace(itemImport, (_match, keyword: string, quote: string, used: string) => {
      check(used, `../${used}`);
      return `${keyword}${quote}@/components/ui/${used}${quote}`;
    });
}

/** An import of a component folder from a block folder, such as `from "../../src/table"`. */
const blockItemImport = /(\bfrom\s+)(["'])(?:\.\.\/)+src\/([a-z0-9-]+)\2/g;

/**
 * Points a block's imports at the installed items: components (`../../src/table`) at
 * `@/components/ui/table` and lib modules (`../../lib/csv/csv`) as `linkItemImports` does. The
 * block's own files keep their relative imports, since they install side by side. Every imported
 * item must be in `uses`.
 */
export function linkBlockImports(
  source: string,
  item: { name: string; uses?: string[] },
  libTargets: Readonly<Record<string, LibTarget>> = {},
): string {
  // Another block's files, such as `../ai-reasoning/ai-reasoning`: blocks install side by side
  // in components/blocks, so the relative path holds as it is. They are set aside while the other
  // imports are linked, so none is taken for a lib module.
  const siblings: string[] = [];
  const masked = source.replace(
    blockSiblingImport,
    (match, _keyword: string, _quote: string, used: string) => {
      if (!item.uses?.includes(used)) {
        throw new Error(`${item.name} imports ../${used}; add "${used}" to uses in its item.json.`);
      }
      siblings.push(match);
      return `${siblingMark}${siblings.length - 1}${siblingMark}`;
    },
  );
  return linkOwnImports(masked, item, libTargets).replace(
    new RegExp(`${siblingMark}(\\d+)${siblingMark}`, "g"),
    (_match, index: string) => siblings[Number(index)] ?? "",
  );
}

/**
 * Points the imports of a template's file at the installed items and files. `file` is its path in
 * the template's folder, such as `next/app/page.tsx`: its relative imports are read from there.
 * Blocks go to `@/components/blocks/<name>`, components and lib modules where `linkItemImports`
 * points them, and the template's own parts to `@/components/templates/<name>`. Files that install
 * together keep their relative imports. Every imported item must be in `uses`.
 */
export function linkTemplateImports(
  source: string,
  item: { name: string; uses?: string[] },
  file: string,
  libTargets: Readonly<Record<string, LibTarget>> = {},
): string {
  const folder = path.posix.join("templates", item.name, path.posix.dirname(file));
  const parts = `templates/${item.name}/`;
  return source.replace(
    /(\bfrom\s+)(["'])(\.\.?\/[^"']+)\2/g,
    (match, keyword: string, quote: string, relative: string) => {
      const target = path.posix.join(folder, relative);
      const link = (to: string) => `${keyword}${quote}${to}${quote}`;
      const [root, used = "", ...rest] = target.split("/");
      if (target.startsWith(parts)) {
        const own = target.slice(parts.length);
        const part = /^(?:shared|next\/components|vite\/components)\/(.+)$/.exec(own)?.[1];
        // Files of one folder, and the routes with their pages, install side by side.
        const together =
          file === "vite/routes.tsx"
            ? "vite/pages"
            : path.posix.dirname(file).split("/").slice(0, 2).join("/");
        if (own.startsWith(`${together}/`)) return match;
        if (part) return link(`@/components/templates/${item.name}/${part}`);
        throw new Error(
          `${item.name}: ${file} can't import ${relative}, which installs elsewhere.`,
        );
      }
      if (!["src", "lib", "blocks"].includes(root as string)) {
        throw new Error(
          `${item.name}: ${file} imports ${relative}, which isn't a component, a block or a lib module.`,
        );
      }
      if (!item.uses?.includes(used)) {
        throw new Error(
          `${item.name}: ${file} imports ${relative}; add "${used}" to uses in its item.json.`,
        );
      }
      if (root === "blocks") return link(`@/components/blocks/${used}/${rest.join("/")}`);
      if (root === "src") return link(`@/components/ui/${used}`);
      const at = libTargets[used];
      const base = at ? libTargetFolders[at] : "@/lib";
      const module = rest.join("/");
      return link(module === used ? `${base}/${used}` : `${base}/${used}/${module}`);
    },
  );
}

/** An import of another block's file from a block folder, such as `from "../ai-tool/ai-tool"`. */
const blockSiblingImport = /(\bfrom\s+)(["'])\.\.\/(?!src\/|lib\/)([a-z0-9-]+)\/[a-z0-9.-]+\2/g;
const siblingMark = "\u0000sibling\u0000";

/**
 * Points a lib module's imports at the installed items, as `linkBlockImports` does for a block's: a
 * lib with React components may be built from core ones (`../../src/button`).
 */
export function linkOwnImports(
  source: string,
  item: { name: string; uses?: string[] },
  libTargets: Readonly<Record<string, LibTarget>>,
): string {
  const linked = source.replace(
    blockItemImport,
    (_match, keyword: string, quote: string, used: string) => {
      if (!item.uses?.includes(used)) {
        throw new Error(
          `${item.name} imports ../../src/${used}; add "${used}" to uses in its item.json.`,
        );
      }
      return `${keyword}${quote}@/components/ui/${used}${quote}`;
    },
  );
  return linkItemImports(linked.replace(libSiblingImport, "$1../../lib/"), item, libTargets);
}

/**
 * Puts an item's `styles.ts`, then its named presets (`presets.ts`) when it has them, above the
 * component in one file.
 */
export function inlineStyles(component: string, styles: string, presets = ""): string {
  const directive = /^\s*["']use client["'];?\s*\n/.exec(component);
  const componentRest = directive ? component.slice(directive[0].length) : component;
  const fromComponent = splitImports(componentRest);
  const fromStyles = splitImports(styles);
  const fromPresets = splitImports(presets);
  const own = /from\s+["']\.\/(?:styles|presets)["']/;
  const imports = [...fromComponent.imports, ...fromStyles.imports, ...fromPresets.imports].filter(
    (statement) => !own.test(statement),
  );
  const unique = mergeImports(imports);
  return [
    directive ? '"use client";\n' : "",
    unique.join("\n"),
    "\n\n",
    ...[fromStyles.body.trim(), fromPresets.body.trim()].flatMap((body) =>
      body ? [body, "\n\n"] : [],
    ),
    fromComponent.body.trim(),
    "\n",
  ].join("");
}

/**
 * Merges import statements that name the same module into one, so an inlined file never declares
 * a name twice. Default and namespace imports, and side-effect imports, are kept as they are.
 */
export function mergeImports(statements: string[]): string[] {
  const named = new Map<string, { specifiers: Map<string, string>; typeOnly: boolean }>();
  const order: string[] = [];
  const other: string[] = [];
  for (const statement of statements) {
    const match = /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+(["'][^"']+["']);?$/s.exec(
      statement.trim(),
    );
    if (!match) {
      if (!other.includes(statement)) other.push(statement);
      continue;
    }
    const [, typeKeyword, list, source] = match as unknown as [
      string,
      string | undefined,
      string,
      string,
    ];
    let entry = named.get(source);
    if (!entry) {
      entry = { specifiers: new Map(), typeOnly: true };
      named.set(source, entry);
      order.push(source);
    }
    const wholeType = Boolean(typeKeyword);
    if (!wholeType) entry.typeOnly = false;
    for (const raw of list
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)) {
      const isType = wholeType || raw.startsWith("type ");
      const name = raw.replace(/^type\s+/, "");
      const local = name.split(/\s+as\s+/).pop() as string;
      const existing = entry.specifiers.get(local);
      // A name imported as a value anywhere stays a value.
      if (existing === undefined || (existing.startsWith("type ") && !isType)) {
        entry.specifiers.set(local, isType ? `type ${name}` : name);
      }
    }
  }
  const merged = order.map((source) => {
    const entry = named.get(source) as { specifiers: Map<string, string>; typeOnly: boolean };
    const specifiers = [...entry.specifiers.values()].sort(bySpecifier);
    if (entry.typeOnly) {
      return importStatement(
        "import type",
        specifiers.map((s) => s.replace(/^type /, "")),
        source,
      );
    }
    return importStatement("import", specifiers, source);
  });
  return [...other, ...merged];
}

/** Installed files keep the line width formatters use (Biome and Prettier as Kolam sets them). */
const lineWidth = 100;

/**
 * One import on a line, or one name a line once it would pass the line width, as formatters do. They
 * keep a single name on its line however long that is.
 */
function importStatement(keyword: string, specifiers: string[], source: string): string {
  const oneLine = `${keyword} { ${specifiers.join(", ")} } from ${source};`;
  if (specifiers.length === 1 || oneLine.length <= lineWidth) return oneLine;
  return `${keyword} {\n${specifiers.map((s) => `  ${s},`).join("\n")}\n} from ${source};`;
}

/**
 * The order import sorters use: letters compare without case, but where two names first differ
 * only in case, the upper-case one comes first (`ComponentProps` before `cloneElement`).
 */
export function naturalCompare(a: string, b: string): number {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i] as string;
    const y = b[i] as string;
    if (x === y) continue;
    const lx = x.toLowerCase();
    const ly = y.toLowerCase();
    if (lx !== ly) return lx < ly ? -1 : 1;
    return x === lx ? 1 : -1;
  }
  return a.length - b.length;
}

/** The marks in a path, in the order import sorters put them: all before digits and letters. */
const pathMarks = "/._-";

/** Import paths in that order, so `./card.engine` comes before `./card-back.engine`. */
export function comparePaths(a: string, b: string): number {
  const at = [...a].findIndex((letter, i) => letter !== b[i]);
  const [x, y] = [a[at], b[at]];
  if (x === undefined || y === undefined) return naturalCompare(a, b);
  const [markX, markY] = [pathMarks.indexOf(x), pathMarks.indexOf(y)];
  if (markX < 0 && markY < 0) return naturalCompare(a, b);
  if (markX < 0 || markY < 0) return markX < 0 ? 1 : -1;
  return markX - markY;
}

/** The name a specifier compares by: its local name, so `RadarChart as Chart` sorts as `Chart`. */
const sortName = (specifier: string) =>
  specifier
    .replace(/^type\s+/, "")
    .split(/\s+as\s+/)
    .pop() as string;

/** A name as a pattern that matches only itself: `$` is a letter in names and a mark in patterns. */
const escaped = (name: string) => name.replaceAll("$", "\\$");

/** Named imports in that order, `type` left out of the comparison, by the name they bind. */
const bySpecifier = (a: string, b: string) => naturalCompare(sortName(a), sortName(b));

/** Packages, then `@/` aliases, then other folders, then the file's own, as import sorters order them. */
function importGroup(source: string): number {
  if (source.startsWith("@/")) return 1;
  if (source.startsWith("..")) return 2;
  if (source.startsWith(".")) return 3;
  return 0;
}

/**
 * The last step for an installed file: its leading imports sorted (packages, then aliases, then
 * relative paths) and each printed on one line, or one name a line when that passes the line
 * width, so a project's formatter and import sorter leave the file as it is. A file with a
 * side-effect import keeps its order, since moving those can change what runs first.
 */
export function tidyImports(source: string): string {
  const directive = /^\s*["']use client["'];?\s*\n/.exec(source);
  const rest = directive ? source.slice(directive[0].length) : source;
  const { imports, body } = splitImports(rest);
  const code = declareNodeEnv(body.trim());
  if (imports.length === 0)
    return code === body.trim() ? source : `${directive ? '"use client";\n\n' : ""}${code}\n`;
  const parsed = imports.map((statement) => {
    const from = /\sfrom\s+["']([^"']+)["'];?$/s.exec(statement);
    return { statement, source: from?.[1] };
  });
  const sideEffect = parsed.some((p) => p.source === undefined);
  const ordered = sideEffect
    ? parsed
    : [...parsed].sort((a, b) => {
        const group = importGroup(a.source as string) - importGroup(b.source as string);
        if (group !== 0) return group;
        return comparePaths(a.source as string, b.source as string);
      });
  const printed = ordered.map(({ statement }) => {
    const named = /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+(["'][^"']+["']);?$/s.exec(statement);
    if (!named) return statement;
    const specifiers = (named[2] as string)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .sort(bySpecifier);
    return importStatement(named[1] ? "import type" : "import", specifiers, named[3] as string);
  });
  return [directive ? '"use client";\n' : "", printed.join("\n"), "\n\n", code, "\n"].join("");
}

/**
 * Declares the one value of `process` a component reads, for its warnings while developing. A Vite
 * project without Node's types replaces it at build time but has no type for it, so its typecheck
 * would fail. The declaration stays inside the file and leaves a project's own types alone.
 */
function declareNodeEnv(body: string): string {
  if (!/\bprocess\.env\.NODE_ENV\b/.test(body) || /\bdeclare const process\b/.test(body))
    return body;
  return `declare const process: { env: { NODE_ENV?: string } };\n\n${body}`;
}

/**
 * Leaves out the named imports some code doesn't read. A shared module brings its imports along with
 * the parts a file takes from it, and a project may treat one that nothing reads as an error.
 */
function readImports(statements: string[], code: string): string[] {
  const reads = (specifier: string) =>
    new RegExp(`(?<![\\w$])${escaped(sortName(specifier))}(?![\\w$])`).test(code);
  return statements.flatMap((statement) => {
    const named = /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+(["'][^"']+["']);?$/s.exec(statement);
    if (!named) return statement;
    const names = (named[2] as string)
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
    const read = names.filter(reads);
    if (read.length === 0) return [];
    return importStatement(named[1] ? "import type" : "import", read, named[3] as string);
  });
}

/** One import statement, or something that may come between imports: a blank line, a comment or a directive. */
const importStatementHere = /import\s[^;]*;[ \t]*\n?/y;
const betweenImports = /\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|(["'])use [a-z]+\1;?/y;

/**
 * Takes the imports at the top of a file apart from the rest. It stops at the first line of code,
 * because a later line that starts with `import` is text, such as a code sample in a template
 * string, and moving it would break the sample and the file.
 */
function splitImports(source: string): { imports: string[]; body: string } {
  const imports: string[] = [];
  let body = "";
  let at = 0;
  while (at < source.length) {
    importStatementHere.lastIndex = at;
    const statement = importStatementHere.exec(source)?.[0];
    if (statement) {
      imports.push(statement.trim());
      at += statement.length;
      continue;
    }
    betweenImports.lastIndex = at;
    const between = betweenImports.exec(source)?.[0];
    if (!between) break;
    body += between;
    at += between.length;
  }
  // Taking an import from between two blank lines leaves both; formatters keep one.
  return { imports, body: body.replace(/\n{3,}/g, "\n\n") + source.slice(at) };
}
