import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { KolamJson, RegistryItem } from "@kolamui/schema";
import { KolamError } from "./errors";
import { aliasToDirectory } from "./project-paths";
import { rewriteImports } from "./write-files";

/** The folder in the components folder that holds each template's own page parts and data. */
export const templateFolder = "templates";

/** The folder at the top of a project for what a template's pages read, such as posts. */
export const contentFolder = "content";

/** The file of a Vite app a template's route objects are added to. */
export const routesFile = "src/routes.tsx";

/** What a template needs to know about the project it goes into. */
export interface TemplateProject {
  readonly framework: "next" | "vite";
  /** The App Router folder: `app` or `src/app`. */
  readonly appDir: string;
  /** The folder of a Vite app's pages. */
  readonly pagesDir: string;
}

/** Templates come for two frameworks; React Router's framework mode has routes of its own. */
export function unsupportedTemplateProject(): KolamError {
  return new KolamError(
    "E_UNSUPPORTED_SETUP",
    "Templates need Next.js (App Router) or Vite + React Router. React Router framework mode isn’t supported.",
  );
}

/**
 * The framework of a project and its route folders, from its package.json and folders. Refuses a
 * project no template fits.
 */
export async function readTemplateProject(root: string): Promise<TemplateProject> {
  let pkg: { dependencies?: object; devDependencies?: object };
  try {
    pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  } catch {
    throw unsupportedTemplateProject();
  }
  const packages = { ...pkg.devDependencies, ...pkg.dependencies };
  const folder = (dir: string) =>
    stat(path.join(root, dir)).then(
      (found) => found.isDirectory(),
      () => false,
    );
  const pagesDir = "src/pages";
  if ("next" in packages) {
    // Next.js itself looks at `app` first, and ignores `src/app` when both are there.
    if (await folder("app")) return { framework: "next", appDir: "app", pagesDir };
    if (await folder("src/app")) return { framework: "next", appDir: "src/app", pagesDir };
  } else if (
    "vite" in packages &&
    !("@react-router/dev" in packages) &&
    ("react-router" in packages || "react-router-dom" in packages)
  ) {
    return { framework: "vite", appDir: "src/app", pagesDir };
  }
  throw unsupportedTemplateProject();
}

/**
 * A template's route objects for a Vite app, as the module `src/routes.tsx` is when the project
 * has none: it exports `routes`. Undefined for a template without a Vite variant.
 */
export function templateRoutes(
  item: RegistryItem,
  config: Pick<KolamJson, "aliases">,
): string | undefined {
  const file = item.variants?.vite?.files.find((entry) => entry.target === "routes");
  return file && rewriteImports(file.content, config);
}

/**
 * The Vite plugins a template needs, such as one that reads MDX: its item names their modules in
 * `meta.vitePlugins`, and each module's default export makes the plugin. Returns each one's name in
 * the config and the path to import it from, which starts at the project's top folder.
 */
export function templateVitePlugins(
  item: RegistryItem,
  config: Pick<KolamJson, "aliases">,
  paths: Record<string, string[]>,
): { name: string; from: string }[] {
  const modules = item.meta?.vitePlugins;
  if (item.kind !== "template" || !Array.isArray(modules)) return [];
  const directory = path.posix.join(
    aliasToDirectory(config.aliases.components, paths),
    templateFolder,
    item.name,
  );
  return modules.map(String).map((module) => ({
    name: module.replace(/-(\w)/g, (_dash, letter: string) => letter.toUpperCase()),
    // Vite reads its config without a bundler, so the path needs its extension.
    from: `./${path.posix.join(directory, module)}.ts`,
  }));
}

/**
 * Adds plugins to the source of a `vite.config.ts`: an import each, and a call at the start of its
 * `plugins` list. One that is already imported is left alone. Undefined when the config has no
 * such list, for the caller to say what to add by hand.
 */
export function addVitePlugins(
  source: string,
  plugins: readonly { name: string; from: string }[],
): string | undefined {
  const missing = plugins.filter(({ from }) => !source.includes(`"${from}"`));
  if (missing.length === 0) return source;
  const list = /\bplugins:\s*\[/;
  if (!list.test(source)) return undefined;
  const calls = missing.map(({ name }) => `${name}(), `).join("");
  const imports = missing.map(({ name, from }) => `import ${name} from "${from}";\n`).join("");
  const last = [...source.matchAll(/^import\s[^;]*?["'][^"']+["'];?[ \t]*\r?\n/gm)].pop();
  const at = last ? last.index + last[0].length : 0;
  const withImports = source.slice(0, at) + imports + source.slice(at);
  return withImports.replace(list, (start) => `${start}${calls}`);
}
