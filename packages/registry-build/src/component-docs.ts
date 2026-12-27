import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { tokens } from "@kolamui/tokens";
import ts from "typescript";
import { engineFiles } from "./engine-files.ts";
import { type BuiltOnLibrary, librariesFor } from "./libraries.ts";
import { readPackageMajors } from "./library-versions.ts";

/**
 * Reads everything a component's docs page shows from its folder in the UI package: the item
 * metadata, the props from its TypeScript types, one example per demo file, the accessibility
 * notes and the primitive it is built on. Every page is generated from this, so a component
 * folder needs no page file of its own.
 */

export type Primitive = "base-ui" | "radix";

export interface ComponentProp {
  name: string;
  /** The type as written in the source, such as `"auto" | "dialog" | "drawer"`. */
  type: string;
  /** The default as code, such as `"md"` or `false`, when the component has one. */
  default?: string;
  /** The JSDoc comment on the prop. */
  description?: string;
  required: boolean;
}

export interface ComponentExample {
  /**
   * `default` for `<name>.demo.tsx`, `all-variants` for `<name>.states.tsx`, otherwise the
   * middle of `<name>.<slug>.demo.tsx`.
   */
  slug: string;
  title: string;
  /** The example's source as a project would write it, per primitives when they differ. */
  source: { "base-ui": string; radix?: string };
}

export interface ComponentDoc {
  name: string;
  title: string;
  summary: string;
  version: string;
  status: "internal" | "preview" | "stable" | "deprecated";
  /** The component index category; items without one get a page but no index card. */
  category?: string;
  /**
   * The effect family, such as `text` or `backgrounds`. An item with one is an effect: its
   * page sits with the effects, not the components.
   */
  family?: string;
  /** For a background: its group, such as `dots-grids`. */
  group?: string;
  /** For an effect: its tags, such as `3d` or `pointer`. */
  tags?: string[];
  /** For an effect: what it shows with reduced motion, as one sentence. */
  reducedMotion?: string;
  keywords: string[];
  primitives: Primitive[];
  /** Other items installed with it when missing. */
  uses: string[];
  /** Files it writes into a project, such as `components/ui/dialog.tsx`. */
  files: string[];
  /**
   * The third-party libraries it installs (not `tailwind-variants`, the primitives or
   * `@kolamui/*`), from its own packages, with their versions and licences.
   */
  libraries: BuiltOnLibrary[];
  props: ComponentProp[];
  examples: ComponentExample[];
  accessibility: string[];
  /**
   * How it moves: each motion moment (enter, exit, press, indicator, expand) and the tokens it
   * reads, so a project can change it without editing the file.
   */
  moments?: ComponentMoment[];
  /**
   * The tokens its borders, depth and surface read, such as `--button-shadow`, so a project or a
   * look can change them without editing the file.
   */
  tokens?: string[];
  /** The primitive's own API docs, per primitives, for items built on one. */
  primitiveDocs: Partial<Record<Primitive, string>>;
  /** For kit items: the full demo the index card and page link to. */
  demo?: string;
}

export interface ComponentMoment {
  /** enter, exit, press, indicator or expand. */
  moment: string;
  /** The CSS variables it reads, such as `--dialog-enter-scale`. */
  tokens: string[];
}

/** Every motion token a moment may name: the moment tokens, durations, easings and springs. */
const motionTokenNames = new Set(
  [
    ...tokens.motion.moments.tokens,
    ...tokens.motion.duration,
    ...tokens.motion.easing,
    ...tokens.motion.spring,
  ].map((token) => `--${token.name}`),
);

const momentNames = ["enter", "exit", "press", "indicator", "expand", "drag", "progress", "hover"];

/** The moments an item.json lists, naming each token or moment that isn't one. */
function readMoments(
  name: string,
  moments: Record<string, string[]> | undefined,
  problems: string[],
): ComponentMoment[] | undefined {
  if (!moments) return undefined;
  return Object.entries(moments).map(([moment, names]) => {
    if (!momentNames.includes(moment)) {
      problems.push(`${name}: "${moment}" is not a motion moment (${momentNames.join(", ")})`);
    }
    for (const token of names) {
      if (!motionTokenNames.has(token)) {
        problems.push(`${name}: moment "${moment}" reads ${token}, which is not a motion token`);
      }
    }
    return { moment, tokens: names };
  });
}

/** Look-wide tokens and the component token groups (button, field, card, overlay …). */
const lookTokenNames = new Set([
  ...tokens.look.tokens.map((token) => `--${token.name}`),
  ...Object.entries(tokens.look.componentTokens).flatMap(([group, entries]) =>
    group === "note" ? [] : Object.keys(entries as Record<string, string>).map((key) => `--${key}`),
  ),
]);
const tokenGroups = Object.keys(tokens.look.componentTokens).filter((group) => group !== "note");

/**
 * The surface tokens an item.json lists. Each must be a look token, a component token, or one of
 * the component's own (`--<name>-…`) or of a shared group (`--field-…`, `--overlay-…`).
 */
function readTokens(name: string, list: string[] | undefined, problems: string[]) {
  if (!list) return undefined;
  const seen = new Set<string>();
  for (const token of list) {
    if (seen.has(token)) problems.push(`${name}: lists ${token} twice in tokens`);
    seen.add(token);
    const own = [name, ...tokenGroups].some((prefix) => token.startsWith(`--${prefix}-`));
    if (!/^--[a-z][a-z0-9-]*$/.test(token) || !(lookTokenNames.has(token) || own)) {
      problems.push(
        `${name}: tokens lists ${token}, which is not a look token or one of ${name}'s own`,
      );
    }
  }
  return list;
}

interface ItemJson {
  name: string;
  kind: string;
  version: string;
  status?: ComponentDoc["status"];
  title: string;
  summary?: string;
  packages?: string[];
  primitivePackages?: Partial<Record<Primitive, string[]>>;
  uses?: string[];
  meta?: {
    category?: string;
    family?: string;
    group?: string;
    tags?: string[];
    reducedMotion?: string;
    keywords?: string[];
    demo?: string;
  };
  accessibility?: string[];
  /** Motion moments and the tokens each reads, such as `{ "press": ["--press-scale"] }`. */
  moments?: Record<string, string[]>;
  /** The tokens its borders, depth and surface read, such as `["--button-shadow"]`. */
  tokens?: string[];
  /** The order of the extra examples, by slug; examples not listed follow alphabetically. */
  examples?: string[];
}

const pascal = (name: string) =>
  name.replace(/(^|-)([a-z0-9])/g, (_, __: string, c: string) => c.toUpperCase());

/** `with-a-form` → "With a form". */
export function exampleTitle(slug: string): string {
  const words = slug.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Props every component takes that the table leaves out. A `style` of a component's own, such as
 * `"powder" | "petals"`, is in it.
 */
const omittedProps = new Set(["children", "className", "style", "ref", "key"]);

/**
 * What the common props do, for a prop whose type has no JSDoc of its own. `{name}` is the
 * component's title in lower case, such as "date picker".
 */
const commonDescriptions: Readonly<Record<string, string>> = {
  open: "Controls whether the {name} is open.",
  defaultOpen: "Open state when uncontrolled.",
  onOpenChange: "Called when the {name} opens or closes.",
  value: "The value, when controlled.",
  defaultValue: "The value when uncontrolled.",
  onValueChange: "Called with the new value when it changes.",
  defaultChecked: "Checked state when uncontrolled.",
  disabled: "Disables the {name}, so it can't be used.",
  required: "Marks the {name} as required in its form.",
  invalid: "Shows the {name} in its error state.",
  placeholder: "Text shown while the {name} is empty.",
  name: "The field name its value is sent under in a form.",
  form: "The id of the form the {name} belongs to.",
  id: "An id for the {name}, such as for a label's htmlFor.",
  min: "The lowest value.",
  max: "The highest value.",
  step: "How much one step changes the value.",
  size: "Size of the {name}.",
  variant: "Visual style of the {name}.",
  orientation: "Lays the {name} out horizontally or vertically.",
  align: "How the {name} lines up with its trigger.",
  side: "The side the {name} sits on.",
  "aria-label": "The {name}'s accessible name, when no visible label names it.",
  "aria-labelledby": "The id of the element that names the {name}.",
  "aria-describedby": "The id of the element that describes the {name}.",
};

/** The description of a common prop, for a component titled `title`. */
export function commonDescription(prop: string, title: string): string | undefined {
  return commonDescriptions[prop]?.replace("{name}", title.toLowerCase());
}

/**
 * Reads every component folder under `uiSrc` (packages/ui/src). Fails, naming each item, when a
 * page would be missing its summary, install command, an example or its accessibility notes.
 */
export async function readComponentDocs(uiSrc: string): Promise<ComponentDoc[]> {
  const folders: { name: string; dir: string; item: ItemJson; files: string[] }[] = [];
  for (const name of (await readdir(uiSrc)).sort()) {
    const dir = path.join(uiSrc, name);
    if (!(await stat(dir)).isDirectory()) continue;
    const item = JSON.parse(await readFile(path.join(dir, "item.json"), "utf8")) as ItemJson;
    if (item.kind !== "component" && item.kind !== "hook") continue;
    folders.push({ name, dir, item, files: (await readdir(dir)).sort() });
  }

  const sources = folders.flatMap(({ name, dir, files }) =>
    ["styles.ts", `${name}.tsx`, "base-ui.tsx"]
      .filter((file) => files.includes(file))
      .map((file) => path.join(dir, file)),
  );
  const program = createProgram(path.dirname(uiSrc), sources);
  const uiRoot = path.resolve(uiSrc, "..");
  const majors = await readPackageMajors(uiRoot);

  const problems: string[] = [];
  const docs: ComponentDoc[] = [];
  for (const { name, dir, item, files } of folders) {
    const examples = await readExamples(name, dir, files, item, problems);
    const hook = item.kind === "hook";
    const hasRadix = files.includes("radix.tsx");
    const singleFile = hook || files.includes(`${name}.tsx`);
    const primitives: Primitive[] = hasRadix || singleFile ? ["base-ui", "radix"] : ["base-ui"];
    const summary = item.summary?.trim() ?? "";
    const accessibility = (item.accessibility ?? []).map((note) => note.trim()).filter(Boolean);
    const missing: string[] = [];
    if (!summary) missing.push("a summary");
    if (!installCommand(name)) missing.push("an install command");
    if (examples.length === 0) missing.push(`an example (${name}.demo.tsx)`);
    if (accessibility.length === 0) missing.push("accessibility notes");
    if (missing.length > 0) problems.push(`${name}: missing ${missing.join(", ")}`);

    const doc: ComponentDoc = {
      name,
      title: item.title,
      summary,
      version: item.version,
      status: item.status ?? "stable",
      keywords: item.meta?.keywords ?? [],
      primitives,
      uses: [...(item.uses ?? [])].sort(),
      files: [
        hook ? `hooks/${name}.ts` : `components/ui/${name}.tsx`,
        ...engineFiles(files, name).map((file) => `components/ui/${file}`),
      ],
      libraries: librariesFor(
        [...(item.packages ?? []), ...Object.values(item.primitivePackages ?? {}).flat()],
        majors,
        name,
      ),
      props: readProps(program, uiRoot, name, item.title, dir, files),
      examples: examples.map((example) => ({
        ...example,
        source: exampleSource(example.raw, name, primitives.includes("radix"), hook),
      })),
      accessibility,
      primitiveDocs: await readPrimitiveDocs(name, dir, files),
    };
    if (item.meta?.category) doc.category = item.meta.category;
    if (item.meta?.family) doc.family = item.meta.family;
    if (item.meta?.group) doc.group = item.meta.group;
    if (item.meta?.tags) doc.tags = item.meta.tags;
    if (item.meta?.reducedMotion) doc.reducedMotion = item.meta.reducedMotion;
    if (item.meta?.demo) doc.demo = item.meta.demo;
    const moments = readMoments(name, item.moments, problems);
    if (moments) doc.moments = moments;
    const surfaceTokens = readTokens(name, item.tokens, problems);
    if (surfaceTokens) doc.tokens = surfaceTokens;
    docs.push(doc);
  }
  if (problems.length > 0) {
    throw new Error(
      `Component pages can't be built:\n${problems.map((problem) => `  ${problem}`).join("\n")}`,
    );
  }
  return docs;
}

/** The command that installs an item. */
export function installCommand(name: string): string {
  return name ? `npx kolamui add ${name}` : "";
}

async function readExamples(
  name: string,
  dir: string,
  files: string[],
  item: ItemJson,
  problems: string[],
): Promise<{ slug: string; title: string; raw: string }[]> {
  const pattern = new RegExp(`^${name}\\.(?:([a-z0-9-]+)\\.)?demo\\.tsx$`);
  const found = new Map<string, string>();
  for (const file of files) {
    const match = pattern.exec(file);
    if (!match) continue;
    found.set(match[1] ?? "default", await readFile(path.join(dir, file), "utf8"));
  }
  const order = item.examples ?? [];
  for (const slug of order) {
    if (!found.has(slug))
      problems.push(
        `${name}: item.json lists example "${slug}" but there is no ${name}.${slug}.demo.tsx`,
      );
  }
  const rest = [...found.keys()].filter((slug) => slug !== "default" && !order.includes(slug));
  const slugs = [
    ...(found.has("default") ? ["default"] : []),
    ...order.filter((slug) => found.has(slug)),
    ...rest.sort(),
  ];
  const examples = slugs.map((slug) => ({
    slug,
    title: exampleTitle(slug),
    raw: withoutPreviewControls(found.get(slug) ?? ""),
  }));
  // The states sheet is the last example: every variant, size and state side by side.
  const sheet = `${name}.states.tsx`;
  if (examples.length > 0 && files.includes(sheet)) {
    const raw = withoutForcedStates(await readFile(path.join(dir, sheet), "utf8"));
    examples.push({ slug: allVariants, title: exampleTitle(allVariants), raw });
  }
  return examples;
}

/**
 * A demo's source without what only the docs preview reads: the `controls` its Customise rail
 * tunes and the `caption` it writes them into, each with the doc comment above it. A project
 * copying the example doesn't need them.
 */
export function withoutPreviewControls(source: string): string {
  return withoutPreviewProps(
    source
      .replace(
        /(?:\/\*\*(?:(?!\*\/)[\s\S])*\*\/\n)?export const controls = \[[\s\S]*?\n\] as const;\n\n?/,
        "",
      )
      .replace(/(?:\/\*\*(?:(?!\*\/)[\s\S])*\*\/\n)?export const caption = [^\n]*;\n\n?/, ""),
  );
}

/**
 * A default example's source without the props the docs preview passes it: the `preview`
 * parameter (or the `...preview` rest beside the example's own props, with its `& Partial<…>`
 * type), its `{...preview}` spread on the root component, and the type imports only they used.
 * In a project the root component takes its props as written.
 */
export function withoutPreviewProps(source: string): string {
  if (!/\{\.\.\.preview\}/.test(source)) return source;
  const stripped = source
    .replace(/\(\s*preview: [^()]*?,?\s*\)(?=\s*\{)/g, "()")
    // An example that takes its own props as well keeps them: only the rest and its type go.
    .replace(/\n\s*\.\.\.preview\n/g, "\n")
    .replace(/\s*&\s*Partial<(?:[^<>]|<[^<>]*>)*>(?=\)\s*\{)/g, "")
    .replace(/\s*\{\.\.\.preview\}/g, "");
  // A type imported only for the parameter is no longer used: the imports are the lines above
  // the code, so a name is still used when it appears after them.
  const body = stripped.replace(/^(?:import [^;]*;\n|\s*\n|"use client";\n)*/, "");
  const used = (name: string) => new RegExp(`\\b${name}\\b`).test(body);
  return stripped
    .replace(/^import type \{([^}]*)\} from "[^"]+";\n/gm, (line, names: string) => {
      const kept = names
        .split(",")
        .map((part) => part.trim())
        .filter((part) => part && used(part));
      return kept.length > 0 ? line.replace(names, ` ${kept.join(", ")} `) : "";
    })
    .replace(/^import \{([^}]*)\} from "[^"]+";\n/gm, (line, names: string) => {
      const parts = names
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      const kept = parts.filter((part) => !(part.startsWith("type ") && !used(part.slice(5))));
      if (kept.length === parts.length) return line;
      return names.includes("\n")
        ? line.replace(names, `\n${kept.map((part) => `  ${part},`).join("\n")}\n`)
        : line.replace(names, ` ${kept.join(", ")} `);
    });
}

/** The slug of the example made from a component's states sheet. */
export const allVariants = "all-variants";

/**
 * A states sheet's source without its forced-state attributes (`data-state-hover`,
 * `data-state-focus`, `data-state-pressed`): the preview uses them to hold a hover or focus
 * still, and in a project those states come from the pointer and keyboard.
 */
export function withoutForcedStates(source: string): string {
  return source.replace(
    /\s+data-state-(?:hover|focus|pressed)(?:=(?:""|\{[^{}]*\}))?(?=[\s/>])/g,
    "",
  );
}

/**
 * A demo's source as it reads in a project: imports point at the project's aliases. The Radix
 * version swaps Base UI's `render` prop for Radix's `asChild` on a wrapping child.
 */
export function exampleSource(
  raw: string,
  name: string,
  radix: boolean,
  hook = false,
): ComponentExample["source"] {
  const base = raw
    .replace(/from "\.\/?"/g, `from "@/${hook ? "hooks" : "components/ui"}/${name}"`)
    .replace(/from "\.\.\/\.\.\/lib\/([a-z0-9-]+)\/[a-z0-9-]+"/g, 'from "@/lib/$1"')
    .replace(/from "\.\.\/\.\.\/demo\/icons"/g, 'from "@/components/icons"')
    .replace(/from "\.\.\/([a-z0-9-]+)"/g, 'from "@/components/ui/$1"');
  if (!radix) return { "base-ui": base };
  const converted = renderToAsChild(base);
  return converted === base ? { "base-ui": base } : { "base-ui": base, radix: converted };
}

/** The index of the brace that closes the one at `open`, skipping strings. */
function closingBrace(source: string, open: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < source.length; i++) {
    const char = source[i];
    if (quote) {
      if (char === "\\") i++;
      else if (char === quote) quote = null;
      continue;
    }
    if (char === '"' || char === "'" || char === "`") quote = char;
    else if (char === "{") depth++;
    else if (char === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** The index of the `>` that ends a JSX opening tag starting at `from`, skipping `{…}`. */
function tagEnd(source: string, from: number): number {
  for (let i = from; i < source.length; i++) {
    const char = source[i];
    if (char === "{") {
      i = closingBrace(source, i);
      if (i === -1) return -1;
    } else if (char === ">") return i;
  }
  return -1;
}

/**
 * Rewrites `<Part render={<a href="#" />}>Text</Part>` as
 * `<Part asChild><a href="#">Text</a></Part>`, the Radix way to change the rendered element.
 */
export function renderToAsChild(source: string): string {
  let result = source;
  for (;;) {
    const at = result.indexOf("render={<");
    if (at === -1) return result;
    const close = closingBrace(result, at + "render=".length);
    const inner = result.slice(at + "render={".length, close).trim();
    const element = /^<([A-Za-z][\w.]*)([\s\S]*?)\s*\/>$/.exec(inner);
    const opening = result.lastIndexOf("<", at);
    const parent = /^<([A-Z][\w.]*)/.exec(result.slice(opening));
    if (close === -1 || !element || !parent) return result;
    const end = tagEnd(result, close + 1);
    if (end === -1) return result;
    const [, tag, attributes] = element;
    const before = result.slice(0, at);
    const afterProp = result.slice(close + 1, end);
    const indent = /^[ \t]*/.exec(result.slice(result.lastIndexOf("\n", opening) + 1))?.[0] ?? "";
    if (result[end - 1] === "/") {
      // A self-closing part takes the element as its only child.
      result = `${before}asChild${afterProp.replace(/\s*\/$/, "")}>\n${indent}  <${tag}${attributes} />\n${indent}</${parent[1]}>${result.slice(end + 1)}`;
      continue;
    }
    const closingTag = `</${parent[1]}>`;
    const childrenEnd = result.indexOf(closingTag, end);
    if (childrenEnd === -1) return result;
    const children = result.slice(end + 1, childrenEnd).replace(/\n/g, "\n  ");
    result = `${before}asChild${afterProp}>\n${indent}  <${tag}${attributes}>${children}</${tag}>\n${indent}${result.slice(childrenEnd)}`;
  }
}

function createProgram(uiRoot: string, rootNames: string[]): ts.Program {
  const configFile = path.join(uiRoot, "tsconfig.json");
  const config = ts.readConfigFile(configFile, ts.sys.readFile);
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, uiRoot);
  return ts.createProgram({ rootNames, options: { ...parsed.options, noEmit: true } });
}

/** The props of `<Pascal>Props`, the component's main props type, in source order. */
function readProps(
  program: ts.Program,
  uiRoot: string,
  name: string,
  title: string,
  dir: string,
  files: string[],
): ComponentProp[] {
  const checker = program.getTypeChecker();
  // A component's props, or a hook's options.
  const typeNames = [`${pascal(name)}Props`, `${pascal(name)}Options`];
  const candidates = ["styles.ts", `${name}.tsx`, "base-ui.tsx"]
    .filter((file) => files.includes(file))
    .map((file) => program.getSourceFile(path.join(dir, file)))
    .filter((file): file is ts.SourceFile => file !== undefined);

  let declaration: ts.InterfaceDeclaration | ts.TypeAliasDeclaration | undefined;
  for (const file of candidates) {
    for (const statement of file.statements) {
      if (
        (ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement)) &&
        typeNames.includes(statement.name.text)
      ) {
        declaration = statement;
        break;
      }
    }
    if (declaration) break;
  }
  if (!declaration) return [];

  const defaults = { ...variantDefaults(candidates), ...destructuredDefaults(candidates, name) };
  const type = checker.getTypeAtLocation(declaration.name);
  const props: ComponentProp[] = [];
  for (const symbol of checker.getPropertiesOfType(type)) {
    const member = symbol.declarations?.[0];
    if (!member) continue;
    const ownStyle =
      symbol.name === "style" &&
      ts.isPropertySignature(member) &&
      !/CSSProperties/.test(member.type?.getText() ?? "");
    if (omittedProps.has(symbol.name) && !ownStyle) continue;
    const file = member.getSourceFile().fileName;
    if (!path.resolve(file).startsWith(uiRoot) || file.includes("node_modules")) continue;
    const typeText =
      ts.isPropertySignature(member) && member.type
        ? member.type.getText()
        : checker.typeToString(checker.getTypeOfSymbolAtLocation(symbol, member));
    const description =
      ts.displayPartsToString(symbol.getDocumentationComment(checker)).trim() ||
      commonDescription(symbol.name, title);
    const tagged = ts
      .getJSDocTags(member)
      .find((tag) => tag.tagName.text === "default")
      ?.comment?.toString()
      .trim();
    const prop: ComponentProp = {
      name: symbol.name,
      type: typeText.replace(/\s+/g, " ").replace(/^\| /, ""),
      required: (symbol.flags & ts.SymbolFlags.Optional) === 0,
    };
    const fallback = tagged ?? defaults[symbol.name];
    if (fallback) prop.default = fallback;
    if (description) prop.description = description;
    props.push(prop);
  }
  return props;
}

/** `defaultVariants` of the styles' `tv()` calls, such as `{ size: '"md"' }`. */
function variantDefaults(files: readonly ts.SourceFile[]): Record<string, string> {
  const found: Record<string, string> = {};
  const visit = (node: ts.Node) => {
    if (
      ts.isPropertyAssignment(node) &&
      node.name.getText() === "defaultVariants" &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const property of node.initializer.properties) {
        if (ts.isPropertyAssignment(property)) {
          found[property.name.getText().replace(/^["']|["']$/g, "")] ??=
            property.initializer.getText();
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  for (const file of files) visit(file);
  return found;
}

/**
 * Defaults written in the component's own parameter list, `({ adaptive = "auto" })`, or, for an
 * effect with named presets, where it takes its props apart:
 * `const { speed = "normal" } = withPreset(props, marqueePresets);`.
 */
function destructuredDefaults(
  files: readonly ts.SourceFile[],
  name: string,
): Record<string, string> {
  const component = pascal(name);
  const found: Record<string, string> = {};
  const read = (parts: ts.BindingName | undefined) => {
    if (!parts || !ts.isObjectBindingPattern(parts)) return;
    for (const element of parts.elements) {
      if (!element.initializer) continue;
      const key = (element.propertyName ?? element.name).getText();
      found[key] = element.initializer.getText();
    }
  };
  const readFunction = (fn: ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression) => {
    read(fn.parameters[0]?.name);
    if (!fn.body || !ts.isBlock(fn.body)) return;
    for (const statement of fn.body.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const { name: parts, initializer } of statement.declarationList.declarations) {
        if (
          initializer &&
          ts.isCallExpression(initializer) &&
          initializer.expression.getText() === "withPreset"
        ) {
          read(parts);
        }
      }
    }
  };
  for (const file of files) {
    for (const statement of file.statements) {
      if (ts.isFunctionDeclaration(statement) && statement.name?.text === component) {
        readFunction(statement);
      }
      if (ts.isVariableStatement(statement)) {
        for (const declaration of statement.declarationList.declarations) {
          if (declaration.name.getText() !== component || !declaration.initializer) continue;
          const init = declaration.initializer;
          const fn = ts.isCallExpression(init) ? init.arguments[0] : init;
          if (fn && (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn))) {
            readFunction(fn);
          }
        }
      }
    }
  }
  return found;
}

const kebab = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const baseUiHelpers = new Set(["direction-provider", "merge-props", "use-render", "utils"]);
const radixHelpers = new Set(["Direction", "Slot", "VisuallyHidden", "Portal", "AccessibleIcon"]);

/** Links to the Base UI and Radix docs of the primitive the item is built on, if any. */
async function readPrimitiveDocs(
  name: string,
  dir: string,
  files: string[],
): Promise<ComponentDoc["primitiveDocs"]> {
  const docs: ComponentDoc["primitiveDocs"] = {};
  if (files.includes("base-ui.tsx")) {
    const source = await readFile(path.join(dir, "base-ui.tsx"), "utf8");
    const parts = [...source.matchAll(/from "@base-ui\/react\/([a-z-]+)"/g)].map((m) => m[1] ?? "");
    const part =
      parts.find((p) => p === name) ??
      (name === "direction" ? "direction-provider" : parts.find((p) => !baseUiHelpers.has(p)));
    if (part) {
      docs["base-ui"] =
        part === "direction-provider"
          ? "https://base-ui.com/react/utils/direction-provider"
          : `https://base-ui.com/react/components/${part}`;
    }
  }
  if (files.includes("radix.tsx")) {
    const source = await readFile(path.join(dir, "radix.tsx"), "utf8");
    const imports = /import\s*\{([^}]*)\}\s*from "radix-ui"/.exec(source)?.[1] ?? "";
    const names = imports
      .split(",")
      .map(
        (entry) =>
          entry
            .trim()
            .split(/\s+as\s+/)[0]
            ?.replace(/^type\s+/, "") ?? "",
      )
      .filter(Boolean);
    const part =
      names.find((n) => kebab(n) === name) ??
      (name === "direction" ? "Direction" : names.find((n) => !radixHelpers.has(n)));
    if (part) {
      docs.radix =
        part === "Direction"
          ? "https://www.radix-ui.com/primitives/docs/utilities/direction"
          : `https://www.radix-ui.com/primitives/docs/components/${kebab(part)}`;
    }
  }
  return docs;
}
