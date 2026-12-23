import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RegistryManifest } from "@kolamui/schema";
import { blockMarkdown } from "./block-markdown.ts";
import type { EffectMeta } from "./effect-controls.ts";
import { writeEffectItems } from "./effect-items.ts";
import { engineFiles } from "./engine-files.ts";
import {
  inlineStyles,
  inlineSystem,
  type LibTarget,
  linkBlockImports,
  linkItemImports,
  tidyImports,
} from "./inline-styles.ts";
import { type ItemPackages, librariesFor, packagesThroughUses } from "./libraries.ts";
import { readPackageMajors } from "./library-versions.ts";

interface ComponentItemJson {
  name: string;
  kind: "component" | "hook";
  version: string;
  status?: "internal" | "preview" | "stable" | "deprecated";
  title: string;
  summary?: string;
  packages?: string[];
  /** npm packages each primitive implementation needs, on top of `packages`. */
  primitivePackages?: Partial<Record<"base-ui" | "radix", string[]>>;
  /** Other items this one imports, such as `field` using `label`. */
  uses?: string[];
  /** Search and index data published with the item, such as `category` and `keywords`. */
  meta?: Record<string, unknown>;
}

/**
 * Turns Kolam's component folders into a standard registry source project: one file per
 * primitive with the shared styles inlined, the lib modules beside them, and a kolam-registry.json
 * that lists them. A folder of kind `hook` holds one plain module, installed into the hooks folder. `docs` (item name → Markdown) becomes each item's `docs` file, which the
 * registry publishes inside the item and as `<name>.md`. `effects` adds each effect's playground
 * controls and named presets to its `meta`. The component effects beside the components (`packages/ui/effects`)
 * join them as items of kind `effect`, and the blocks (`packages/ui/blocks`) as items of kind
 * `block`. The result builds with the same checks as any other registry.
 */
export async function writeSourceProject(
  uiSrc: string,
  outDir: string,
  docs: ReadonlyMap<string, string> = new Map(),
  effects: EffectMeta = new Map(),
): Promise<RegistryManifest> {
  await rm(outDir, { recursive: true, force: true });
  const system = await readSystem(path.join(uiSrc, "..", "system"));
  const libTargets = await readLibTargets(path.join(uiSrc, "..", "lib"));
  const items: RegistryManifest["items"] = [];
  for (const name of (await readdir(uiSrc)).sort()) {
    const folder = path.join(uiSrc, name);
    if (!(await stat(folder)).isDirectory()) continue;
    const item = JSON.parse(
      await readFile(path.join(folder, "item.json"), "utf8"),
    ) as ComponentItemJson;
    if (item.name !== name) {
      throw new Error(`${folder}/item.json is named ${item.name}; it must match its folder.`);
    }
    const read = (file: string) => readFile(path.join(folder, file), "utf8").catch(() => "");
    const shared = { styles: await read("styles.ts"), presets: await read("presets.ts") };
    // A component that uses no primitive is one <name>.tsx file that serves both primitives.
    const uses = item.uses?.length ? { uses: [...item.uses].sort() } : {};
    const fullMeta = { ...item.meta, ...effects.get(name) };
    const meta = Object.keys(fullMeta).length > 0 ? { meta: fullMeta } : {};
    const docsFile = await writeDocs(outDir, name, docs.get(name));
    if (item.kind === "hook") {
      const target = `registry/hooks/${name}.ts`;
      if (!(await emit(outDir, target, folder, `${name}.ts`, shared, system, item, libTargets)))
        throw new Error(`${folder} is a hook, so it needs its module, ${name}.ts.`);
      items.push({
        name: item.name,
        kind: item.kind,
        version: item.version,
        title: item.title,
        ...(item.status ? { status: item.status } : {}),
        ...(item.summary ? { summary: item.summary } : {}),
        ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
        ...uses,
        files: [target],
        ...docsFile,
        ...meta,
      });
      continue;
    }
    if (
      await emit(
        outDir,
        `registry/ui/${name}.tsx`,
        folder,
        `${name}.tsx`,
        shared,
        system,
        item,
        libTargets,
      )
    ) {
      const engines = await emitEngines(outDir, folder, item, system, libTargets);
      items.push({
        name: item.name,
        kind: item.kind,
        version: item.version,
        title: item.title,
        ...(item.status ? { status: item.status } : {}),
        ...(item.summary ? { summary: item.summary } : {}),
        primitives: ["base-ui", "radix"],
        ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
        ...uses,
        files: [`registry/ui/${name}.tsx`, ...engines],
        ...docsFile,
        ...meta,
      });
      continue;
    }
    const primitives: ("base-ui" | "radix")[] = ["base-ui"];
    await emit(
      outDir,
      `registry/ui/${name}.tsx`,
      folder,
      "base-ui.tsx",
      shared,
      system,
      item,
      libTargets,
    );
    const hasRadix = await emit(
      outDir,
      `registry/radix/${name}.tsx`,
      folder,
      "radix.tsx",
      shared,
      system,
      item,
      libTargets,
    );
    if (hasRadix) primitives.push("radix");

    const primitivePackages = Object.fromEntries(
      primitives.flatMap((primitive) => {
        const list = item.primitivePackages?.[primitive];
        return list?.length ? [[primitive, [...list].sort()]] : [];
      }),
    );
    items.push({
      name: item.name,
      kind: item.kind,
      version: item.version,
      title: item.title,
      ...(item.status ? { status: item.status } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
      primitives,
      ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
      ...(Object.keys(primitivePackages).length > 0 ? { primitivePackages } : {}),
      ...uses,
      files: [`registry/ui/${name}.tsx`],
      ...(hasRadix ? { variants: { radix: { files: [`registry/radix/${name}.tsx`] } } } : {}),
      ...docsFile,
      ...meta,
    });
  }
  items.push(...(await writeLibItems(path.join(uiSrc, "..", "lib"), outDir, system, libTargets)));
  items.push(...(await writeEffectItems(path.join(uiSrc, "..", "effects"), outDir)));
  items.push(
    ...(await writeBlockItems(
      path.join(uiSrc, "..", "blocks"),
      outDir,
      libTargets,
      docs,
      new Map(items.map((entry) => [entry.name, entry])),
      await readPackageMajors(path.join(uiSrc, "..")),
    )),
  );
  items.sort((a, b) => a.name.localeCompare(b.name));
  const manifest: RegistryManifest = { name: "kolam", items };
  await writeFile(
    path.join(outDir, "kolam-registry.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );
  return manifest;
}

/** Writes an item's docs Markdown into the source project and returns its `docs` field. */
async function writeDocs(
  outDir: string,
  name: string,
  markdown: string | undefined,
): Promise<{ docs?: string }> {
  if (markdown === undefined) return {};
  const file = `docs/${name}.md`;
  await mkdir(path.join(outDir, "docs"), { recursive: true });
  await writeFile(path.join(outDir, file), markdown);
  return { docs: file };
}

interface LibItemJson extends Omit<ComponentItemJson, "kind" | "primitivePackages"> {
  kind: "lib";
  /** The alias folder the module installs into instead of `lib`, such as `components`. */
  target?: LibTarget;
}

/** The lib items that install outside the lib folder, by name, with the folder they go to. */
async function readLibTargets(libDir: string): Promise<Record<string, LibTarget>> {
  const targets: Record<string, LibTarget> = {};
  let names: string[] = [];
  try {
    names = await readdir(libDir);
  } catch {
    return targets;
  }
  for (const name of names) {
    const file = path.join(libDir, name, "item.json");
    if (!(await exists(file))) continue;
    const item = JSON.parse(await readFile(file, "utf8")) as LibItemJson;
    if (item.target) targets[item.name] = item.target;
  }
  return targets;
}

/**
 * Turns the lib folders (`packages/ui/lib/<name>/`, holding `item.json` and `<name>.ts`, or
 * `<name>.tsx` for a module with React components) into lib items: plain modules with no
 * primitive, installed into the project's lib folder, or the folder `target` names. What they
 * import from the shared system is put into the file, as it is for a component.
 */
async function writeLibItems(
  libDir: string,
  outDir: string,
  system: Readonly<Record<string, string>>,
  libTargets: Readonly<Record<string, LibTarget>>,
): Promise<RegistryManifest["items"]> {
  let names: string[] = [];
  try {
    names = (await readdir(libDir)).sort();
  } catch {
    return [];
  }
  const items: RegistryManifest["items"] = [];
  for (const name of names) {
    const folder = path.join(libDir, name);
    if (!(await stat(folder)).isDirectory()) continue;
    const item = JSON.parse(await readFile(path.join(folder, "item.json"), "utf8")) as LibItemJson;
    if (item.name !== name) {
      throw new Error(`${folder}/item.json is named ${item.name}; it must match its folder.`);
    }
    if (item.kind !== "lib") {
      throw new Error(`${folder}/item.json has kind ${item.kind}; items in lib/ are kind lib.`);
    }
    const file = (await exists(path.join(folder, `${name}.tsx`))) ? `${name}.tsx` : `${name}.ts`;
    const target = `registry/lib/${file}`;
    const source = await readFile(path.join(folder, file), "utf8");
    await mkdir(path.join(outDir, "registry/lib"), { recursive: true });
    await writeFile(
      path.join(outDir, target),
      tidyImports(linkItemImports(inlineSystem(source, system), item, libTargets)),
    );
    items.push({
      name: item.name,
      kind: "lib",
      version: item.version,
      title: item.title,
      ...(item.status ? { status: item.status } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
      ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
      ...(item.uses?.length ? { uses: [...item.uses].sort() } : {}),
      files: [item.target ? { path: target, target: item.target } : target],
    });
  }
  return items;
}

interface BlockItemJson extends Omit<ComponentItemJson, "kind" | "primitivePackages"> {
  kind: "block";
}

/**
 * Turns the block folders (`packages/ui/blocks/<name>/`, holding `item.json` and the block's
 * files) into block items: every file but the tests, with imports of components and lib modules
 * pointed at the project's aliases, installed together into `components/blocks/<name>/`. Each
 * block's docs are its entry in `docs`, or else Markdown made from its description, install
 * command, the libraries it and the items it uses (`others`) are built on, `meta.preview` page
 * and code, served as `/r/<name>.md`.
 */
async function writeBlockItems(
  blocksDir: string,
  outDir: string,
  libTargets: Readonly<Record<string, LibTarget>>,
  docs: ReadonlyMap<string, string>,
  others: ReadonlyMap<string, ItemPackages>,
  majors: Readonly<Record<string, string>>,
): Promise<RegistryManifest["items"]> {
  let names: string[] = [];
  try {
    names = (await readdir(blocksDir)).sort();
  } catch {
    return [];
  }
  const items: RegistryManifest["items"] = [];
  for (const name of names) {
    const folder = path.join(blocksDir, name);
    if (!(await stat(folder)).isDirectory()) continue;
    const item = JSON.parse(
      await readFile(path.join(folder, "item.json"), "utf8"),
    ) as BlockItemJson;
    if (item.name !== name) {
      throw new Error(`${folder}/item.json is named ${item.name}; it must match its folder.`);
    }
    if (item.kind !== "block") {
      throw new Error(
        `${folder}/item.json has kind ${item.kind}; items in blocks/ are kind block.`,
      );
    }
    if (item.meta?.category === "ai") checkAiUses(item, names, others);
    const files = (await readdir(folder))
      .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
      .sort();
    await mkdir(path.join(outDir, "registry/blocks", name), { recursive: true });
    const installed: { name: string; code: string }[] = [];
    for (const file of files) {
      const source = await readFile(path.join(folder, file), "utf8");
      const code = tidyImports(linkBlockImports(source, item, libTargets));
      await writeFile(path.join(outDir, "registry/blocks", name, file), code);
      installed.push({ name: file, code });
    }
    // The block's own file comes first in its Markdown, then the files it imports.
    installed.sort((a, b) => Number(isMain(b.name, name)) - Number(isMain(a.name, name)));
    const preview = typeof item.meta?.preview === "string" ? item.meta.preview : undefined;
    const libraries = librariesFor(
      packagesThroughUses(name, new Map([...others, [name, item]])),
      majors,
      name,
    );
    const docsFile = await writeDocs(
      outDir,
      name,
      docs.get(name) ??
        blockMarkdown({
          name,
          title: item.title,
          summary: item.summary,
          uses: item.uses ? [...item.uses].sort() : undefined,
          packages: item.packages ? [...item.packages].sort() : undefined,
          libraries,
          preview,
          files: installed,
        }),
    );
    items.push({
      name: item.name,
      kind: "block",
      version: item.version,
      title: item.title,
      ...(item.status ? { status: item.status } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
      ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
      ...(item.uses?.length ? { uses: [...item.uses].sort() } : {}),
      files: [`registry/blocks/${name}/*`],
      ...docsFile,
      ...(item.meta && Object.keys(item.meta).length > 0 ? { meta: item.meta } : {}),
    });
  }
  return items;
}

/**
 * An AI block is built from core components and other AI blocks only, so installing one never
 * brings in anything else, such as a model client.
 */
export function checkAiUses(
  item: { name: string; uses?: string[] },
  blockNames: readonly string[],
  others: ReadonlyMap<string, unknown>,
): void {
  for (const used of item.uses ?? []) {
    const other = others.get(used) as { kind?: string } | undefined;
    const core = other?.kind === "component";
    const aiBlock = used.startsWith("ai-") && blockNames.includes(used);
    if (!core && !aiBlock) {
      throw new Error(
        `${item.name} uses ${used}, which is neither a core component nor an AI block.`,
      );
    }
  }
}

async function exists(file: string): Promise<boolean> {
  return stat(file).then(
    () => true,
    () => false,
  );
}

/** The shared system modules (`packages/ui/system/*.ts`), by name. */
async function readSystem(dir: string): Promise<Record<string, string>> {
  const modules: Record<string, string> = {};
  let files: string[] = [];
  try {
    files = await readdir(dir);
  } catch {
    return modules;
  }
  for (const file of files) {
    if (file.endsWith(".ts") && !file.endsWith(".test.ts")) {
      modules[file.slice(0, -3)] = await readFile(path.join(dir, file), "utf8");
    }
  }
  return modules;
}

async function emit(
  outDir: string,
  target: string,
  folder: string,
  file: string,
  shared: { styles: string; presets: string },
  system: Readonly<Record<string, string>>,
  item: Pick<ComponentItemJson, "name" | "uses">,
  libTargets: Readonly<Record<string, LibTarget>>,
): Promise<boolean> {
  let component: string;
  try {
    component = await readFile(path.join(folder, file), "utf8");
  } catch {
    return false;
  }
  const destination = path.join(outDir, target);
  await mkdir(path.dirname(destination), { recursive: true });
  const joined =
    shared.styles || shared.presets
      ? inlineStyles(component, shared.styles, shared.presets)
      : component;
  await writeFile(
    destination,
    tidyImports(linkItemImports(inlineSystem(joined, system), item, libTargets)),
  );
  return true;
}

/**
 * Writes an item's engines, the code its component loads only when it is first needed, such as a
 * background's shader. They install beside the component, which imports them by name. They may
 * import each other, and take types from the item's `styles.ts`, which the component's file holds
 * once installed.
 */
async function emitEngines(
  outDir: string,
  folder: string,
  item: Pick<ComponentItemJson, "name" | "uses">,
  system: Readonly<Record<string, string>>,
  libTargets: Readonly<Record<string, LibTarget>>,
): Promise<string[]> {
  const written: string[] = [];
  for (const file of engineFiles(await readdir(folder), item.name)) {
    const source = await readFile(path.join(folder, file), "utf8");
    if (/^import (?!type\b)[^;]*["']\.\/(?:styles|presets)["']/m.test(source)) {
      throw new Error(`${item.name}: ${file} may only import types from ./styles.`);
    }
    const linked = source.replace(/(["'])\.\/styles\1/g, `$1./${item.name}$1`);
    await writeFile(
      path.join(outDir, "registry/ui", file),
      tidyImports(linkItemImports(inlineSystem(linked, system), item, libTargets)),
    );
    written.push(`registry/ui/${file}`);
  }
  return written;
}

/** Whether a file is the block's own file, `<name>.tsx`, rather than one it imports. */
function isMain(file: string, name: string): boolean {
  return file === `${name}.tsx` || file === `${name}.ts`;
}
