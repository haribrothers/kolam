import path from "node:path";
import { ts } from "ts-morph";

/** What adding a template's routes to `src/routes.tsx` comes to. */
export interface RoutesMerge {
  /** The whole file afterwards; undefined when it has no list of routes to add to. */
  code?: string;
  /** Paths added to the list. */
  added: string[];
  /** Paths the list already had, for a page that isn't the template's. */
  skipped: string[];
  /** The routes as code, for a person to add by hand when `code` is missing. */
  byHand?: string;
}

const parse = (code: string) =>
  ts.createSourceFile("routes.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

/** The value inside `x as T`, `x satisfies T` and `(x)`. */
function bare(node: ts.Expression): ts.Expression {
  return ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node)
    ? bare(node.expression)
    : node;
}

/**
 * The array the app's routes are listed in: `const routes = [...]`, a default-exported array, or
 * the one handed to `createBrowserRouter`, in that order.
 */
function routesArray(file: ts.SourceFile): ts.ArrayLiteralExpression | undefined {
  let named: ts.ArrayLiteralExpression | undefined;
  let exported: ts.ArrayLiteralExpression | undefined;
  let created: ts.ArrayLiteralExpression | undefined;
  const asArray = (node: ts.Expression | undefined) => {
    const value = node && bare(node);
    return value && ts.isArrayLiteralExpression(value) ? value : undefined;
  };
  const visit = (node: ts.Node) => {
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === "routes")
      named ??= asArray(node.initializer);
    if (ts.isExportAssignment(node)) exported ??= asArray(node.expression);
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      /^create\w+Router$/.test(node.expression.text)
    )
      created ??= asArray(node.arguments[0]);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return named ?? exported ?? created;
}

function property(object: ts.ObjectLiteralExpression, name: string): ts.Expression | undefined {
  for (const entry of object.properties) {
    if (
      ts.isPropertyAssignment(entry) &&
      (ts.isIdentifier(entry.name) || ts.isStringLiteral(entry.name)) &&
      entry.name.text === name
    )
      return entry.initializer;
  }
  return undefined;
}

/** `/orders/:id` and `orders/:number/` lead to the same page, so they compare equal. */
function samePath(value: string): string {
  const parts = value.split("/").filter(Boolean);
  return `/${parts.map((part) => (part.startsWith(":") ? ":" : part)).join("/")}`;
}

/** Every address the list has a page for, nested routes included, with the page's name in the file. */
function addresses(array: ts.ArrayLiteralExpression, parent = ""): Map<string, string | undefined> {
  const found = new Map<string, string | undefined>();
  for (const element of array.elements) {
    const object = bare(element);
    if (!ts.isObjectLiteralExpression(object)) continue;
    const own = property(object, "path");
    const text = own && ts.isStringLiteralLike(own) ? own.text : undefined;
    // A path the file works out can't be compared, and neither can what is inside it.
    if (own && text === undefined) continue;
    const at = text?.startsWith("/") ? text : `${parent}/${text ?? ""}`;
    const children = property(object, "children");
    const nested = children && bare(children);
    const inner = nested && ts.isArrayLiteralExpression(nested) ? addresses(nested, at) : new Map();
    // A layout without a path of its own has no address: its children do.
    if (
      text !== undefined ||
      object.properties.some((entry) => entry.name?.getText() === "index")
    ) {
      if (!inner.has(samePath(at))) found.set(samePath(at), pageOf(object));
    }
    for (const [address, page] of inner) if (!found.has(address)) found.set(address, page);
  }
  return found;
}

/** The component a route shows, by its name in the file. */
function pageOf(object: ts.ObjectLiteralExpression): string | undefined {
  const component = property(object, "Component");
  if (component && ts.isIdentifier(component)) return component.text;
  const element = property(object, "element");
  if (element && ts.isJsxSelfClosingElement(bare(element)))
    return (bare(element) as ts.JsxSelfClosingElement).tagName.getText();
  return undefined;
}

interface Import {
  from: string;
  /** `default`, or the name it is exported by. */
  name: string;
}

/** The values a file imports, by their name in the file. */
function importsOf(file: ts.SourceFile): Map<string, Import> {
  const found = new Map<string, Import>();
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
      continue;
    const from = statement.moduleSpecifier.text;
    const clause = statement.importClause;
    if (clause?.name) found.set(clause.name.text, { from, name: "default" });
    const bindings = clause?.namedBindings;
    if (!bindings) continue;
    if (ts.isNamespaceImport(bindings)) found.set(bindings.name.text, { from, name: "*" });
    else
      for (const one of bindings.elements)
        found.set(one.name.text, { from, name: (one.propertyName ?? one.name).text });
  }
  return found;
}

/** The addresses of a routes file, as they are written. */
export function listedRoutes(code: string): string[] {
  return (routesArray(parse(code))?.elements ?? []).flatMap((element) => {
    const object = bare(element);
    const own = ts.isObjectLiteralExpression(object) ? property(object, "path") : undefined;
    return own && ts.isStringLiteralLike(own) ? [own.text] : [];
  });
}

/** Every name the file uses, so a new import never takes one. */
function namesIn(file: ts.SourceFile): Set<string> {
  const names = new Set<string>();
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node)) names.add(node.text);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return names;
}

interface Edit {
  at: number;
  /** Where the text it replaces ends; nothing is replaced when left out. */
  to?: number;
  text: string;
}

function applied(code: string, edits: Edit[]): string {
  // From the end, so an edit never moves the place of the next. Two at one place keep their order.
  return [...edits]
    .reverse()
    .sort((a, b) => b.at - a.at)
    .reduce(
      (text, edit) => text.slice(0, edit.at) + edit.text + text.slice(edit.to ?? edit.at),
      code,
    );
}

/** Where the line's own trailing comment ends, so an addition goes under it. */
function afterComment(code: string, from: number): number {
  const comment = /^[ \t]*(?:\/\/[^\r\n]*|\/\*[^\r\n]*?\*\/)/.exec(code.slice(from));
  return from + (comment?.[0].length ?? 0);
}

/**
 * Adds a template's routes to the project's own `src/routes.tsx`. Only what is new goes in, as text
 * between what is there: the file keeps its formatting, comments, quotes and order. A route for an
 * address the file already has stays as the owner wrote it.
 *
 * `resolve` turns an import into the file it leads to, so `@/pages/shop` and `./pages/shop` are
 * known to be the same page.
 */
export function mergeRoutes(
  current: string,
  template: string,
  resolve: (specifier: string) => string = (specifier) => specifier,
): RoutesMerge {
  const file = parse(current);
  const incoming = parse(template);
  const theirs = routesArray(incoming);
  if (!theirs) throw new Error("The template's routes file exports no `routes` array.");
  const list = routesArray(file);
  const mine = importsOf(file);
  const needed = importsOf(incoming);
  const taken = list ? addresses(list) : new Map<string, string | undefined>();
  const names = namesIn(file);

  const added: string[] = [];
  const skipped: string[] = [];
  const routes: string[] = [];
  const imports: string[] = [];
  const quote = quoteOf(file) ?? '"';
  const end = semicolons(file) ? ";" : "";

  /** The name to use here for something the template imports; imports it when the file doesn't. */
  const renamed = new Map<string, string>();
  const localName = (name: string): string => {
    const known = renamed.get(name);
    if (known) return known;
    const wanted = needed.get(name) as Import;
    const same = [...mine].find(
      ([, { from, name: exported }]) =>
        exported === wanted.name && resolve(from) === resolve(wanted.from),
    );
    let local = same?.[0] ?? name;
    if (!same) {
      for (let n = 2; names.has(local); n++) local = `${name}${n}`;
      names.add(local);
      const what =
        wanted.name === "default"
          ? local
          : `{ ${wanted.name === local ? local : `${wanted.name} as ${local}`} }`;
      imports.push(`import ${what} from ${quote}${wanted.from}${quote}${end}`);
    }
    renamed.set(name, local);
    return local;
  };

  for (const element of theirs.elements) {
    const object = bare(element);
    if (!ts.isObjectLiteralExpression(object)) continue;
    const own = property(object, "path");
    const address = own && ts.isStringLiteralLike(own) ? own.text : "/";
    if (taken.has(samePath(address))) {
      const page = taken.get(samePath(address));
      const theirPage = needed.get(pageOf(object) ?? "");
      const myPage = page === undefined ? undefined : mine.get(page);
      const already = myPage && theirPage && resolve(myPage.from) === resolve(theirPage.from);
      if (!already) skipped.push(address);
      continue;
    }
    added.push(address);
    routes.push(withNames(object, incoming, needed, localName, quote));
  }

  if (!list) {
    return {
      added: [],
      skipped,
      byHand: [...imports, "", ...routes.map((one) => `${one},`)].join("\n"),
    };
  }
  if (added.length === 0) return { code: current, added, skipped };

  const eol = current.includes("\r\n") ? "\r\n" : "\n";
  const edits = [
    ...listEdits(current, file, list, routes, eol),
    ...(imports.length > 0 ? [importEdit(current, file, imports, eol)] : []),
  ];
  return { code: applied(current, edits), added, skipped };
}

/** A route object's code, with the template's names swapped for the file's and its quotes too. */
function withNames(
  object: ts.ObjectLiteralExpression,
  source: ts.SourceFile,
  imported: Map<string, Import>,
  localName: (name: string) => string,
  quote: string,
): string {
  const start = object.getStart(source);
  let text = object.getText(source);
  const swaps: { at: number; length: number; text: string }[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isStringLiteral(node) && !node.text.includes(quote) && !node.text.includes("\\"))
      swaps.push({
        at: node.getStart(source) - start,
        length: node.getWidth(source),
        text: `${quote}${node.text}${quote}`,
      });
    const isName = ts.isPropertyAssignment(node.parent) && node.parent.name === node;
    if (ts.isIdentifier(node) && !isName && imported.has(node.text))
      swaps.push({
        at: node.getStart(source) - start,
        length: node.getWidth(source),
        text: localName(node.text),
      });
    ts.forEachChild(node, visit);
  };
  visit(object);
  for (const swap of swaps.sort((a, b) => b.at - a.at))
    text = `${text.slice(0, swap.at)}${swap.text}${text.slice(swap.at + swap.length)}`;
  return text;
}

/** Puts the new routes after the last one, in the list's own shape: over lines, or on one. */
function listEdits(
  code: string,
  file: ts.SourceFile,
  list: ts.ArrayLiteralExpression,
  routes: string[],
  eol: string,
): Edit[] {
  const lineOf = (at: number) => file.getLineAndCharacterOfPosition(at).line;
  const indentAt = (at: number) =>
    /^[ \t]*/.exec(code.slice(file.getPositionOfLineAndCharacter(lineOf(at), 0)))?.[0] ?? "";
  const open = list.getStart(file);
  const close = list.getEnd() - 1;
  const last = list.elements.at(-1);
  if (!last) {
    const outer = indentAt(open);
    const indent = `${outer}${outer.includes("\t") ? "\t" : "  "}`;
    // Only the space before the closing bracket goes: a comment in the empty list stays.
    const kept = code.slice(open + 1, close).trimEnd();
    const lines = routes.map((one) => `${eol}${indent}${one},`).join("");
    return [{ at: open + 1 + kept.length, to: close, text: `${lines}${eol}${outer}` }];
  }
  const comma = list.elements.hasTrailingComma ? list.elements.end : undefined;
  if (lineOf(open) === lineOf(close)) {
    const text = routes.join(", ");
    return comma ? [{ at: comma, text: ` ${text},` }] : [{ at: last.getEnd(), text: `, ${text}` }];
  }
  const indent = indentAt(last.getStart(file));
  // The last route gets a comma when it had none, and the list ends as it did before.
  const lines = routes.map((one) => `${eol}${indent}${one}`).join(",");
  return [
    ...(comma ? [] : [{ at: last.getEnd(), text: "," }]),
    { at: afterComment(code, comma ?? last.getEnd()), text: comma ? `${lines},` : lines },
  ];
}

/** Puts new imports after the last one, or at the top after any directive. */
function importEdit(code: string, file: ts.SourceFile, imports: string[], eol: string): Edit {
  const last = file.statements.filter((one) => ts.isImportDeclaration(one)).at(-1);
  const directive = file.statements
    .filter((one) => ts.isExpressionStatement(one) && ts.isStringLiteral(one.expression))
    .at(-1);
  const after = last ?? directive;
  if (!after) return { at: 0, text: `${imports.join(eol)}${eol}${eol}` };
  return {
    at: afterComment(code, after.getEnd()),
    text: `${last ? "" : eol}${eol}${imports.join(eol)}`,
  };
}

function quoteOf(file: ts.SourceFile): string | undefined {
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement)) return statement.moduleSpecifier.getText(file)[0];
  }
  return undefined;
}

const semicolons = (file: ts.SourceFile) => {
  const first = file.statements.find((one) => ts.isImportDeclaration(one)) ?? file.statements[0];
  return !first || first.getText(file).endsWith(";");
};

/**
 * Where an import from `src/routes.tsx` leads, without its ending: `src/pages/shop` for both
 * `./pages/shop` and `@/pages/shop`. A package keeps its name.
 */
export function routeImportResolver(paths: Record<string, string[]>) {
  return (specifier: string): string => {
    const plain = (file: string) => path.posix.normalize(file).replace(/\.[cm]?[jt]sx?$/, "");
    if (specifier.startsWith(".")) return plain(path.posix.join("src", specifier));
    for (const [pattern, [target]] of Object.entries(paths)) {
      const prefix = pattern.replace(/\*$/, "");
      if (pattern.endsWith("*") && target?.endsWith("*") && specifier.startsWith(prefix))
        return plain(target.replace(/\*$/, "") + specifier.slice(prefix.length));
    }
    return specifier;
  };
}
