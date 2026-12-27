import path from "node:path";
import { ts } from "ts-morph";
import {
  applied,
  bare,
  eolOf,
  importEdit,
  importsOf,
  listEdits,
  namesIn,
  parse,
  property,
  quoteOf,
  semicolons,
} from "./source-edits";

/** A plugin's name in the config, and the module whose default export makes it. */
export interface VitePlugin {
  name: string;
  from: string;
}

export interface PluginsMerge {
  /** The whole config afterwards; undefined when it has no list of plugins to add to. */
  code?: string;
  /** The names of the plugins added. */
  added: string[];
  /** The lines to add by hand when `code` is missing. */
  byHand?: string;
}

/** What a function gives back when that is plain to see: one value, and no other return. */
function returned(fn: ts.ArrowFunction | ts.FunctionExpression): ts.Expression | undefined {
  if (!ts.isBlock(fn.body)) return bare(fn.body);
  const returns = fn.body.statements.filter((one) => ts.isReturnStatement(one));
  const branches = fn.body.statements.some(
    (one) => !ts.isReturnStatement(one) && !ts.isVariableStatement(one),
  );
  const only = returns.length === 1 && !branches ? returns[0]?.expression : undefined;
  return only && bare(only);
}

/** The object a config file exports, through `defineConfig`, a function or a name for it. */
function configObject(file: ts.SourceFile): ts.ObjectLiteralExpression | undefined {
  const exported = file.statements.find((one) => ts.isExportAssignment(one));
  const follow = (
    node: ts.Expression | undefined,
    depth = 0,
  ): ts.ObjectLiteralExpression | undefined => {
    const value = node && bare(node);
    if (!value || depth > 4) return undefined;
    if (ts.isObjectLiteralExpression(value)) return value;
    if (
      ts.isCallExpression(value) &&
      ts.isIdentifier(value.expression) &&
      value.expression.text === "defineConfig"
    )
      return follow(value.arguments[0], depth + 1);
    if (ts.isArrowFunction(value) || ts.isFunctionExpression(value))
      return follow(returned(value), depth + 1);
    if (ts.isIdentifier(value)) {
      for (const statement of file.statements) {
        if (!ts.isVariableStatement(statement)) continue;
        for (const one of statement.declarationList.declarations)
          if (ts.isIdentifier(one.name) && one.name.text === value.text)
            return follow(one.initializer, depth + 1);
      }
    }
    return undefined;
  };
  return follow(exported?.expression);
}

const withoutEnding = (file: string) => path.posix.normalize(file).replace(/\.[cm]?[jt]s$/, "");

/**
 * Adds a template's plugins to the project's own Vite config: an import each, and a call at the end
 * of its `plugins`. Only the list of the exported config itself counts, so a `plugins` of PostCSS
 * or of a worker is never taken for it. A plugin the config already imports stays as it is, even
 * when its owner took it out of the list.
 */
export function mergeVitePlugins(current: string, plugins: readonly VitePlugin[]): PluginsMerge {
  const file = parse(current);
  const imports = [...importsOf(file).values()].map((one) => withoutEnding(one.from));
  const missing = plugins.filter((plugin) => !imports.includes(withoutEnding(plugin.from)));
  if (missing.length === 0) return { code: current, added: [] };

  const quote = quoteOf(file) ?? '"';
  const end = semicolons(file) ? ";" : "";
  const names = namesIn(file);
  const added = missing.map(({ name, from }) => {
    let local = name;
    for (let n = 2; names.has(local); n++) local = `${name}${n}`;
    names.add(local);
    return { name: local, line: `import ${local} from ${quote}${from}${quote}${end}` };
  });
  const calls = added.map(({ name }) => `${name}()`);
  const lines = added.map(({ line }) => line);

  const config = configObject(file);
  const value = config && property(config, "plugins");
  const list = value && bare(value);
  if (!list || !ts.isArrayLiteralExpression(list)) {
    return { added: [], byHand: [...lines, "", `plugins: [${calls.join(", ")}],`].join("\n") };
  }
  const eol = eolOf(current);
  return {
    code: applied(current, [
      ...listEdits(current, file, list, calls, eol),
      importEdit(current, file, lines, eol),
    ]),
    added: added.map(({ name }) => name),
  };
}
