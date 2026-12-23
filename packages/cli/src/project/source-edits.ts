import { ts } from "ts-morph";

/**
 * Small edits to a file its owner wrote, such as `src/routes.tsx` or `vite.config.ts`: what is new
 * goes in as text between what is there, so formatting, comments, quotes and order stay.
 */

export const parse = (code: string, name = "file.tsx") =>
  ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

/** The line ending the file uses. */
export const eolOf = (code: string) => (code.includes("\r\n") ? "\r\n" : "\n");

/** The value inside `x as T`, `x satisfies T` and `(x)`. */
export function bare(node: ts.Expression): ts.Expression {
  return ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isParenthesizedExpression(node)
    ? bare(node.expression)
    : node;
}

export function property(
  object: ts.ObjectLiteralExpression,
  name: string,
): ts.Expression | undefined {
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

export interface Import {
  from: string;
  /** `default`, or the name it is exported by. */
  name: string;
}

/** The values a file imports, by their name in the file. */
export function importsOf(file: ts.SourceFile): Map<string, Import> {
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

/** Every name the file uses, so a new import never takes one. */
export function namesIn(file: ts.SourceFile): Set<string> {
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

export function applied(code: string, edits: Edit[]): string {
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

/** Puts new items after the last one of a list, in the list's own shape: over lines, or on one. */
export function listEdits(
  code: string,
  file: ts.SourceFile,
  list: ts.ArrayLiteralExpression,
  items: string[],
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
    const lines = items.map((one) => `${eol}${indent}${one},`).join("");
    return [{ at: open + 1 + kept.length, to: close, text: `${lines}${eol}${outer}` }];
  }
  const comma = list.elements.hasTrailingComma ? list.elements.end : undefined;
  if (lineOf(open) === lineOf(close)) {
    const text = items.join(", ");
    return comma ? [{ at: comma, text: ` ${text},` }] : [{ at: last.getEnd(), text: `, ${text}` }];
  }
  const indent = indentAt(last.getStart(file));
  // The last item gets a comma when it had none, and the list ends as it did before.
  const lines = items.map((one) => `${eol}${indent}${one}`).join(",");
  return [
    ...(comma ? [] : [{ at: last.getEnd(), text: "," }]),
    { at: afterComment(code, comma ?? last.getEnd()), text: comma ? `${lines},` : lines },
  ];
}

/** Puts new imports after the last one, or at the top after any directive. */
export function importEdit(
  code: string,
  file: ts.SourceFile,
  imports: string[],
  eol: string,
): Edit {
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

export function quoteOf(file: ts.SourceFile): string | undefined {
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement)) return statement.moduleSpecifier.getText(file)[0];
  }
  return undefined;
}

export const semicolons = (file: ts.SourceFile) => {
  const first = file.statements.find((one) => ts.isImportDeclaration(one)) ?? file.statements[0];
  return !first || first.getText(file).endsWith(";");
};
