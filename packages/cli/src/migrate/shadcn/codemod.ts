import path from "node:path";
import type { ExportDeclaration, ImportDeclaration, SourceFile } from "ts-morph";

/** A component file that moves (or stays) and the names it exports under Kolam. */
export interface ModuleRewrite {
  /** The shadcn/ui file, relative to the project, without its extension. */
  from: string;
  /** The Kolam file, relative to the project, without its extension. */
  to: string;
  /** shadcn export name → Kolam export name, where they differ. */
  exports: Record<string, string>;
  /** Every name the Kolam file exports. */
  provides: ReadonlySet<string>;
  kolam: string;
}

/** Named imports from an npm package that move to a Kolam file (`toast` from sonner). */
export interface PackageRewrite {
  name: string;
  /** The import path to use instead, such as `@/components/ui/toast`. */
  specifier?: string;
  /** The Kolam file, relative to the project, without its extension; used without `specifier`. */
  to?: string;
  provides: ReadonlySet<string>;
  kolam: string;
}

export interface CodemodInput {
  /** Source files that may need rewriting: path relative to the project → content. */
  files: Map<string, string>;
  /** tsconfig `compilerOptions.paths`, with targets relative to the project. */
  paths: Record<string, string[]>;
  modules: ModuleRewrite[];
  packages: PackageRewrite[];
  /** Point next-themes at Kolam's `data-mode` attribute instead of the `dark` class. */
  themeAttribute: boolean;
}

export interface CodemodResult {
  /** Files whose text changed: path → new content. */
  changed: Map<string, string>;
  /** Imported names the Kolam file doesn't export. */
  missing: { file: string; name: string; kolam: string }[];
  /** Package imports left alone because the Kolam file lacks some of the names. */
  kept: { file: string; name: string; names: string[] }[];
}

const stripExtension = (file: string) =>
  file.replace(/\.(?:[cm]?[jt]sx?)$/, "").replace(/\/index$/, "");

/** The project file an import path points at (without extension), or null for a package. */
export function resolveSpecifier(
  spec: string,
  importer: string,
  paths: Record<string, string[]>,
): string | null {
  if (spec.startsWith(".")) {
    return stripExtension(
      path.posix.normalize(path.posix.join(path.posix.dirname(importer), spec)),
    );
  }
  for (const [pattern, targets] of Object.entries(paths)) {
    const target = targets[0];
    if (!target) continue;
    if (pattern.endsWith("*") && target.endsWith("*")) {
      const prefix = pattern.slice(0, -1);
      if (spec.startsWith(prefix)) {
        const joined = path.posix.normalize(target.slice(0, -1) + spec.slice(prefix.length));
        return stripExtension(joined.replace(/^\.\//, ""));
      }
    } else if (pattern === spec) {
      return stripExtension(path.posix.normalize(target).replace(/^\.\//, ""));
    }
  }
  return null;
}

/** The import path for the moved file, written the way the old one was. */
function movedSpecifier(spec: string, importer: string, from: string, to: string): string {
  if (path.posix.dirname(from) === path.posix.dirname(to)) {
    const oldName = path.posix.basename(from);
    const newName = path.posix.basename(to);
    return spec.replace(new RegExp(`${oldName}((?:/index)?(?:\\.[cm]?[jt]sx?)?)$`), `${newName}$1`);
  }
  return relativeSpecifier(importer, to);
}

function relativeSpecifier(importer: string, to: string): string {
  const relative = path.posix.relative(path.posix.dirname(importer), to);
  return relative.startsWith(".") ? relative : `./${relative}`;
}

type Declaration = ImportDeclaration | ExportDeclaration;

/**
 * Rewrites imports with ts-morph, touching only the import paths and the renamed identifiers so
 * the rest of each file keeps its formatting: paths to replaced components follow the Kolam file
 * name, renamed exports are renamed wherever the file uses them, and npm imports a Kolam item
 * replaces move to it.
 */
export async function rewriteImports(input: CodemodInput): Promise<CodemodResult> {
  const { Node, Project, SyntaxKind, ts } = await import("ts-morph");
  const project = new Project({
    useInMemoryFileSystem: true,
    skipLoadingLibFiles: true,
    compilerOptions: { jsx: ts.JsxEmit.Preserve, allowJs: true, noResolve: true },
  });
  const result: CodemodResult = { changed: new Map(), missing: [], kept: [] };

  for (const [file, text] of input.files) {
    const source: SourceFile = project.createSourceFile(`/${file}`, text, { overwrite: true });
    const declarations: Declaration[] = [
      ...source.getImportDeclarations(),
      ...source.getExportDeclarations(),
    ];
    for (const declaration of declarations) {
      const spec = declaration.getModuleSpecifierValue();
      if (spec === undefined) continue;
      const target = resolveSpecifier(spec, file, input.paths);
      const rewrite = target ? input.modules.find((m) => m.from === target) : undefined;
      if (rewrite) {
        if (rewrite.to !== rewrite.from) {
          declaration.setModuleSpecifier(movedSpecifier(spec, file, rewrite.from, rewrite.to));
        }
        renameNames(Node, declaration, rewrite, file, result);
        continue;
      }
      const pkg = input.packages.find((p) => p.name === spec);
      if (pkg && declaration.getKind() === SyntaxKind.ImportDeclaration) {
        const imported = declaration as ImportDeclaration;
        const names = imported.getNamedImports().map((n) => n.getName());
        const lacking = names.filter((n) => !pkg.provides.has(n));
        if (imported.getDefaultImport() || imported.getNamespaceImport() || lacking.length > 0) {
          result.kept.push({ file, name: pkg.name, names: lacking });
        } else if (names.length > 0) {
          imported.setModuleSpecifier(pkg.specifier ?? relativeSpecifier(file, pkg.to ?? ""));
        }
      }
    }

    if (input.themeAttribute) {
      for (const attribute of source.getDescendantsOfKind(SyntaxKind.JsxAttribute)) {
        if (attribute.getNameNode().getText() !== "attribute") continue;
        const element = attribute.getParent()?.getParent();
        const tag =
          element && "getTagNameNode" in element
            ? (element as { getTagNameNode(): { getText(): string } }).getTagNameNode().getText()
            : "";
        if (!/^(?:ThemeProvider|NextThemesProvider)$/.test(tag)) continue;
        const initializer = attribute.getInitializer();
        if (initializer?.getText() === '"class"' || initializer?.getText() === "'class'") {
          attribute.setInitializer('"data-mode"');
        }
      }
    }

    const next = source.getFullText();
    if (next !== text) result.changed.set(file, next);
  }
  return result;
}

function renameNames(
  Node: typeof import("ts-morph").Node,
  declaration: Declaration,
  rewrite: ModuleRewrite,
  file: string,
  result: CodemodResult,
): void {
  const specifiers =
    "getNamedImports" in declaration
      ? declaration.getNamedImports()
      : (declaration as ExportDeclaration).getNamedExports();
  for (const specifier of specifiers) {
    const name = specifier.getName();
    const renamed = rewrite.exports[name];
    if (renamed && renamed !== name) {
      if (specifier.getAliasNode() || "getNamedExports" in declaration) {
        if (!specifier.getAliasNode() && "getNamedExports" in declaration) {
          specifier.setAlias(name);
        }
        specifier.setName(renamed);
      } else {
        const node = specifier.getNameNode();
        if (Node.isIdentifier(node)) node.rename(renamed);
        else specifier.setName(renamed);
      }
    }
    const kolamName = renamed ?? name;
    if (!rewrite.provides.has(kolamName)) {
      result.missing.push({ file, name: kolamName, kolam: rewrite.kolam });
    }
  }
}

/** The names a source file exports, read without a type checker. */
export function exportedNames(source: string): Set<string> {
  const names = new Set<string>();
  for (const m of source.matchAll(
    /export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|var|function\*?|class|type|interface|enum)\s+(\w+)/g,
  )) {
    names.add(m[1] as string);
  }
  for (const m of source.matchAll(/export\s+(?:type\s+)?\{([^}]*)\}/g)) {
    for (const part of (m[1] as string).split(",")) {
      const name = part
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)
        .pop();
      if (name) names.add(name);
    }
  }
  return names;
}
