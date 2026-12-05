import { createRequire } from "node:module";
import path from "node:path";
import { KolamError } from "@kolamui/registry";
import type * as TS from "typescript";

/** One row of a props table. */
export interface PropRow {
  name: string;
  type: string;
  required: boolean;
  default?: string;
  description?: string;
}

/** An exported component and its props, or an exported function and its signature. */
export interface ExportDoc {
  name: string;
  kind: "component" | "function";
  props: PropRow[];
  signature?: string;
}

type TypeScript = typeof TS;

/** TypeScript from the registry project; `kolam docs` reads props with the project's own version. */
export function loadTypeScript(root: string): TypeScript {
  try {
    return createRequire(path.join(root, "package.json"))("typescript") as TypeScript;
  } catch {
    throw new KolamError(
      "E_VALIDATION",
      "kolam docs reads props with TypeScript. Run npm install -D typescript in this project.",
    );
  }
}

function compilerOptions(ts: TypeScript, root: string): TS.CompilerOptions {
  const file = ts.findConfigFile(root, ts.sys.fileExists, "tsconfig.json");
  const base: TS.CompilerOptions = {
    jsx: ts.JsxEmit.Preserve,
    strict: true,
    skipLibCheck: true,
    noEmit: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
  };
  if (!file) return base;
  const read = ts.readConfigFile(file, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(read.config ?? {}, ts.sys, path.dirname(file));
  return {
    ...parsed.options,
    ...base,
    ...(parsed.options.paths ? { paths: parsed.options.paths } : {}),
  };
}

/** The default written in a destructured parameter (`{ size = "md" }`), by prop name. */
function destructuredDefaults(ts: TypeScript, parameter: TS.ParameterDeclaration) {
  const defaults = new Map<string, string>();
  if (ts.isObjectBindingPattern(parameter.name)) {
    for (const element of parameter.name.elements) {
      const key = element.propertyName ?? element.name;
      if (element.initializer && ts.isIdentifier(key)) {
        defaults.set(key.text, element.initializer.getText());
      }
    }
  }
  return defaults;
}

/**
 * Reads the exported components of a source file and their props from its TypeScript types: the
 * props declared in the project (not the HTML attributes they extend), with type, default (from
 * the destructured parameter or a `@default` tag) and JSDoc description.
 */
export function readExports(ts: TypeScript, root: string, fileName: string): ExportDoc[] {
  const program = ts.createProgram([fileName], compilerOptions(ts, root));
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(fileName);
  if (!source) return [];
  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (!moduleSymbol) return [];
  const docs: ExportDoc[] = [];
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    const declaration = symbol.valueDeclaration ?? symbol.declarations?.[0];
    if (!declaration) continue;
    let fn: TS.SignatureDeclaration | undefined;
    if (ts.isFunctionDeclaration(declaration)) fn = declaration;
    else if (
      ts.isVariableDeclaration(declaration) &&
      declaration.initializer &&
      (ts.isArrowFunction(declaration.initializer) ||
        ts.isFunctionExpression(declaration.initializer))
    ) {
      fn = declaration.initializer;
    }
    if (!fn) continue;
    const name = symbol.getName();
    const signature = checker.getSignatureFromDeclaration(fn);
    if (!/^[A-Z]/.test(name)) {
      docs.push({
        name,
        kind: "function",
        props: [],
        ...(signature ? { signature: `${name}${checker.signatureToString(signature)}` } : {}),
      });
      continue;
    }
    const parameter = fn.parameters[0];
    const props: PropRow[] = [];
    if (parameter) {
      const defaults = destructuredDefaults(ts, parameter);
      const type = checker.getTypeAtLocation(parameter);
      for (const prop of type.getProperties()) {
        const propDeclaration = prop.valueDeclaration ?? prop.declarations?.[0];
        if (!propDeclaration || propDeclaration.getSourceFile().fileName.includes("node_modules")) {
          continue;
        }
        const optional = (prop.flags & ts.SymbolFlags.Optional) !== 0;
        let typeText = checker.typeToString(
          checker.getTypeOfSymbolAtLocation(prop, propDeclaration),
          undefined,
          ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType,
        );
        if (optional) typeText = typeText.replace(/ \| undefined$/, "");
        typeText = typeText.replace(/'/g, '"');
        const description = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim();
        const tagged = prop
          .getJsDocTags(checker)
          .find((tag) => tag.name === "default")
          ?.text?.map((part) => part.text)
          .join("");
        const fallback = defaults.get(prop.getName()) ?? tagged;
        props.push({
          name: prop.getName(),
          type: typeText,
          required: !optional,
          ...(fallback ? { default: fallback } : {}),
          ...(description ? { description } : {}),
        });
      }
    }
    docs.push({ name, kind: "component", props });
  }
  return docs;
}

const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");

/** A props table in the layout of Kolam's component pages: Prop, Type, Default, Description. */
export function propsTable(props: PropRow[]): string {
  if (props.length === 0) return "This component takes no props of its own.";
  return [
    "| Prop | Type | Default | Description |",
    "| --- | --- | --- | --- |",
    ...props.map(
      (prop) =>
        `| \`${prop.name}\` | \`${cell(prop.type)}\` | ${prop.default ? `\`${cell(prop.default)}\`` : prop.required ? "required" : "—"} | ${cell(prop.description ?? "")} |`,
    ),
  ].join("\n");
}
