/**
 * Joins a primitive implementation and its shared styles into the one file users install.
 * Import statements must end with a semicolon (the formatter guarantees it).
 */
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
