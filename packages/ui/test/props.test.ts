// @vitest-environment node
import { readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Every component's public props must match reference/props.d.ts: same names, same types. The
// Radix variant may differ from Base UI only in the documented places below.

const root = fileURLToPath(new URL("..", import.meta.url));
const reference = path.join(root, "reference/props.d.ts");
const src = path.join(root, "src");
const folders = readdirSync(src).filter((name) => statSync(path.join(src, name)).isDirectory());
const sourceFiles = folders.flatMap((name) =>
  ["base-ui.tsx", "radix.tsx", `${name}.tsx`]
    .map((file) => path.join(src, name, file))
    .filter((file) => {
      try {
        return statSync(file).isFile();
      } catch {
        return false;
      }
    }),
);

const program = ts.createProgram([reference, ...sourceFiles], {
  jsx: ts.JsxEmit.ReactJSX,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  target: ts.ScriptTarget.ES2022,
  strict: true,
  skipLibCheck: true,
  noEmit: true,
});
const checker = program.getTypeChecker();

/** Exported function components of a file: name -> props type. */
function exportedProps(file: string): Map<string, ts.Type> {
  const out = new Map<string, ts.Type>();
  const sf = program.getSourceFile(file);
  const moduleSymbol = sf && checker.getSymbolAtLocation(sf);
  if (!moduleSymbol) return out;
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    const type = checker.getTypeOfSymbol(symbol);
    const [signature] = type.getCallSignatures();
    const [props] = signature?.getParameters() ?? [];
    if (props && /^[A-Z]/.test(symbol.name)) out.set(symbol.name, checker.getTypeOfSymbol(props));
  }
  return out;
}

/** The props declared in the reference interface `<Name>Props` (not the extra children/className). */
function referenceProps(name: string): Map<string, ts.Type> {
  const out = new Map<string, ts.Type>();
  const sf = program.getSourceFile(reference);
  const moduleSymbol = sf && checker.getSymbolAtLocation(sf);
  const symbol =
    moduleSymbol && checker.getExportsOfModule(moduleSymbol).find((s) => s.name === `${name}Props`);
  if (!symbol) return out;
  const type = checker.getDeclaredTypeOfSymbol(symbol);
  for (const prop of type.getProperties()) out.set(prop.name, checker.getTypeOfSymbol(prop));
  return out;
}

const same = (a: ts.Type, b: ts.Type) => {
  const strip = (t: ts.Type) => checker.getNonNullableType(t);
  return (
    checker.isTypeAssignableTo(strip(a), strip(b)) && checker.isTypeAssignableTo(strip(b), strip(a))
  );
};

function propsOf(type: ts.Type, name: string): ts.Type | undefined {
  const prop = type.getProperty(name);
  return prop ? checker.getTypeOfSymbol(prop) : undefined;
}

/** Props that differ between the variants by design: the reference lists both sides. */
const baseUiOnly = new Set(["render"]);
const radixOnly = new Set(["asChild"]);

const referenceNames = (() => {
  const sf = program.getSourceFile(reference);
  const moduleSymbol = sf && checker.getSymbolAtLocation(sf);
  return (moduleSymbol ? checker.getExportsOfModule(moduleSymbol) : [])
    .map((s) => s.name)
    .filter((n) => /^[A-Z]/.test(n) && !n.endsWith("Props"));
})();

const implementations = folders.flatMap((folder) => {
  const base = exportedProps(path.join(src, folder, "base-ui.tsx"));
  const single = exportedProps(path.join(src, folder, `${folder}.tsx`));
  const radix = exportedProps(path.join(src, folder, "radix.tsx"));
  return [...base, ...single].map(([name, props]) => ({
    folder,
    name,
    props,
    radix: radix.get(name),
  }));
});
const checked = implementations.filter((c) => referenceNames.includes(c.name));

it("reads the reference", () => {
  expect(referenceNames.length).toBeGreaterThanOrEqual(74);
});

describe.each(checked.map((c) => [c.name, c] as const))("%s props", (name, component) => {
  const expected = referenceProps(name);

  it("match the reference in name and type (Base UI)", () => {
    for (const [prop, type] of expected) {
      if (radixOnly.has(prop)) continue;
      const actual = propsOf(component.props, prop);
      expect(actual, `${name}.${prop} is missing`).toBeDefined();
      if (actual) expect(same(actual, type), `${name}.${prop} has another type`).toBe(true);
    }
  });

  it.runIf(component.radix)("differ on Radix only where documented", () => {
    const radix = component.radix as ts.Type;
    const names = new Set([
      ...component.props.getProperties().map((p) => p.name),
      ...radix.getProperties().map((p) => p.name),
    ]);
    for (const prop of names) {
      if (baseUiOnly.has(prop) || radixOnly.has(prop)) continue;
      if (
        expected.has(prop) &&
        /value|onValueChange|onSelect|onClick/.test(prop) &&
        documentedDifference(name, prop)
      )
        continue;
      const base = propsOf(component.props, prop);
      const other = propsOf(radix, prop);
      expect(base && other, `${name}.${prop} exists on only one variant`).toBeTruthy();
      if (base && other)
        expect(same(base, other), `${name}.${prop} differs between variants`).toBe(true);
    }
  });
});

/** The documented differences beyond render/asChild: slider value and menu item actions. */
function documentedDifference(component: string, prop: string): boolean {
  if (component === "Slider") return prop === "value" || prop === "onValueChange";
  return /Menu/.test(component) && (prop === "onClick" || prop === "onSelect");
}
