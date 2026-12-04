/**
 * Joins a primitive implementation and its shared styles into the one file users install.
 * Import statements must end with a semicolon (the formatter guarantees it).
 */
/** Relative imports of the shared system module, from a component folder or its styles. */
const systemImport = /from\s+["'](?:\.\.\/)+system\/([\w-]+)["']/;

/**
 * Replaces imports of the shared system (`../../system/control`) with the code they import, minus
 * `export`, so the installed file needs nothing outside itself. `system` maps module name to source.
 */
export function inlineSystem(source: string, system: Readonly<Record<string, string>>): string {
  const directive = /^\s*["']use client["'];?\s*\n/.exec(source);
  const rest = directive ? source.slice(directive[0].length) : source;
  const { imports, body } = splitImports(rest);
  const kept: string[] = [];
  const inlined: string[] = [];
  const seen = new Set<string>();
  for (const statement of imports) {
    const match = systemImport.exec(statement);
    if (!match) {
      kept.push(statement);
      continue;
    }
    const name = match[1] as string;
    const code = system[name];
    if (code === undefined) throw new Error(`Unknown system module "${name}".`);
    if (seen.has(name)) continue;
    seen.add(name);
    const parsed = splitImports(code);
    kept.push(...parsed.imports);
    inlined.push(parsed.body.trim().replace(/^export\s+/gm, ""));
  }
  if (inlined.length === 0) return source;
  return [
    directive ? '"use client";\n' : "",
    [...new Set(kept)].join("\n"),
    kept.length > 0 ? "\n\n" : "",
    inlined.join("\n\n"),
    "\n\n",
    body.trim(),
    "\n",
  ].join("");
}

export function inlineStyles(component: string, styles: string): string {
  const directive = /^\s*["']use client["'];?\s*\n/.exec(component);
  const componentRest = directive ? component.slice(directive[0].length) : component;
  const fromComponent = splitImports(componentRest);
  const fromStyles = splitImports(styles);
  const imports = [
    ...fromComponent.imports.filter((statement) => !/from\s+["']\.\/styles["']/.test(statement)),
    ...fromStyles.imports,
  ];
  const unique = [...new Set(imports)];
  return [
    directive ? '"use client";\n' : "",
    unique.join("\n"),
    "\n\n",
    fromStyles.body.trim(),
    "\n\n",
    fromComponent.body.trim(),
    "\n",
  ].join("");
}

function splitImports(source: string): { imports: string[]; body: string } {
  const imports: string[] = [];
  const body = source.replace(/^import\s[^;]*;[ \t]*\n?/gm, (statement) => {
    imports.push(statement.trim());
    return "";
  });
  return { imports, body };
}
