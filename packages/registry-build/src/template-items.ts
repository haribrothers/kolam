import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import type { RegistryManifest } from "@kolamui/schema";
import { siteOrigin } from "./block-markdown.ts";
import { type LibTarget, linkTemplateImports, tidyImports } from "./inline-styles.ts";

/** The categories of the templates gallery, as `meta.category` names them. */
export const templateCategories = [
  "dashboards",
  "business",
  "commerce",
  "communication",
  "consumer",
  "marketing",
  "content",
] as const;

interface TemplateItemJson {
  name: string;
  kind: "template";
  version: string;
  status?: "internal" | "preview" | "stable" | "deprecated";
  title: string;
  summary?: string;
  packages?: string[];
  uses?: string[];
  meta?: Record<string, unknown>;
}

/** The folders of a template's source, and the target each installs into. */
const folders = [
  { from: "shared", variant: undefined, target: "components" },
  { from: "content", variant: undefined, target: "content" },
  { from: "next/app", variant: "next", target: "app" },
  { from: "next/components", variant: "next", target: "components" },
  { from: "vite/pages", variant: "vite", target: "pages" },
  { from: "vite/components", variant: "vite", target: "components" },
] as const;

/** The file that holds a template's route objects. */
const viteRoutes = "vite/routes.tsx";

/**
 * Turns the template folders (`packages/ui/templates/<name>/`) into template items:
 *
 * - `item.json`: the item, with its gallery `meta.category` and `meta.stack`;
 * - `shared/`: the parts and data every framework's pages use, installed into
 *   `components/templates/<name>/`;
 * - `content/`: MDX files the pages read, such as posts, installed into `content/` at the top of
 *   the project;
 * - `next/app/`: App Router files, installed into the project's app folder at the same paths;
 * - `vite/routes.tsx`: a module that exports `routes`, an array of route objects each with a
 *   `path`, added to the project's `src/routes.tsx`;
 * - `vite/pages/<name>/`: the pages those routes show, installed into `src/pages/<name>/`;
 * - `next/components/` and `vite/components/`: parts only one framework needs, installed beside the
 *   shared ones.
 *
 * Files import each other, blocks, components and lib modules by relative path; the installed ones
 * use the project's aliases. Both frameworks must have the same routes, which become
 * `meta.routes`.
 */
export async function writeTemplateItems(
  templatesDir: string,
  outDir: string,
  libTargets: Readonly<Record<string, LibTarget>>,
): Promise<RegistryManifest["items"]> {
  let names: string[];
  try {
    names = (await readdir(templatesDir)).sort();
  } catch {
    return [];
  }
  const items: RegistryManifest["items"] = [];
  for (const name of names) {
    const folder = path.join(templatesDir, name);
    if (!(await stat(folder)).isDirectory()) continue;
    const item = JSON.parse(
      await readFile(path.join(folder, "item.json"), "utf8"),
    ) as TemplateItemJson;
    checkTemplate(item, name);

    const root = `registry/templates/${name}`;
    const files: { path: string; target: "components" | "content" }[] = [];
    const variants = {
      next: { files: [] as { path: string; target: "app" | "components" }[] },
      vite: { files: [] as { path: string; target: "pages" | "routes" | "components" }[] },
    };
    const written = new Map<string, string>();
    for (const { from, variant, target } of folders) {
      const sources = await (target === "content" ? postsIn : modulesIn)(path.join(folder, from));
      if (sources.length === 0) continue;
      for (const file of sources) {
        // Two folders can install into one, so a file of one can't take the other's place.
        const installed = `${variant ?? "shared"}:${target}/${file}`;
        const shared =
          target === "components" ? written.get(`shared:${target}/${file}`) : undefined;
        if (shared) {
          throw new Error(`${name}: ${from}/${file} installs over ${shared}. Rename one of them.`);
        }
        written.set(installed, `${from}/${file}`);
        await writeModule(folder, outDir, `${from}/${file}`, item, libTargets);
      }
      const entry = { path: `${root}/${from}/**/*`, target };
      if (variant === undefined) files.push(entry as (typeof files)[number]);
      else (variants[variant].files as (typeof entry)[]).push(entry);
    }
    for (const file of await modulesIn(path.join(folder, "vite/pages"))) {
      if (!file.startsWith(`${name}/`)) {
        throw new Error(
          `${name}: vite/pages/${file} belongs in vite/pages/${name}/, so it never meets a page of the app's own.`,
        );
      }
    }
    const plugins = Array.isArray(item.meta?.vitePlugins) ? item.meta.vitePlugins : [];
    for (const plugin of plugins) {
      if (written.has(`vite:components/${String(plugin)}.ts`)) continue;
      throw new Error(
        `${name}: meta.vitePlugins names ${String(plugin)}, but there is no vite/components/${String(plugin)}.ts.`,
      );
    }
    const routes = await readFile(path.join(folder, viteRoutes), "utf8").catch(() => undefined);
    if (routes === undefined) {
      throw new Error(`${name} has no ${viteRoutes}, which lists its routes for Vite.`);
    }
    await writeModule(folder, outDir, viteRoutes, item, libTargets);
    variants.vite.files.push({ path: `${root}/${viteRoutes}`, target: "routes" });

    const nextPaths = nextRoutes(await modulesIn(path.join(folder, "next/app")));
    const vitePaths = routePaths(routes);
    if (nextPaths.length === 0 || [...nextPaths].sort().join() !== [...vitePaths].sort().join()) {
      throw new Error(
        `${name} must have the same routes in both frameworks. Next.js: ${nextPaths.join(", ") || "none"}. Vite: ${vitePaths.join(", ") || "none"}.`,
      );
    }

    const docs = `docs/${name}.md`;
    await mkdir(path.join(outDir, "docs"), { recursive: true });
    await writeFile(path.join(outDir, docs), templateMarkdown(item, vitePaths));
    items.push({
      name: item.name,
      kind: "template",
      version: item.version,
      title: item.title,
      ...(item.status ? { status: item.status } : {}),
      ...(item.summary ? { summary: item.summary } : {}),
      ...(item.packages?.length ? { packages: [...item.packages].sort() } : {}),
      ...(item.uses?.length ? { uses: [...item.uses].sort() } : {}),
      files,
      variants,
      docs,
      meta: { ...item.meta, preview: templatePreviewUrl(name), routes: vitePaths },
    });
  }
  return items;
}

/** Where the site shows a template running. */
export const templatePreviewUrl = (name: string) => `/templates/${name}/preview`;

/** The gallery needs a category and a stack, so a template without them is never silently left out. */
export function checkTemplate(item: TemplateItemJson, folder: string): void {
  if (item.name !== folder) {
    throw new Error(
      `templates/${folder}/item.json is named ${item.name}; it must match its folder.`,
    );
  }
  if (item.kind !== "template") {
    throw new Error(
      `templates/${folder}/item.json has kind ${item.kind}; items in templates/ are kind template.`,
    );
  }
  const category = item.meta?.category;
  if (!(templateCategories as readonly unknown[]).includes(category)) {
    throw new Error(
      `${item.name} has ${category === undefined ? "no meta.category" : `an unknown meta.category, ${String(category)}`}. Use one of ${templateCategories.join(", ")}.`,
    );
  }
  const stack = item.meta?.stack;
  if (!Array.isArray(stack) || stack.length === 0) {
    throw new Error(`${item.name} has no meta.stack. List what it runs on, such as "Next.js".`);
  }
}

/** The TypeScript modules of a folder and the folders in it, as relative paths, without tests. */
async function modulesIn(dir: string): Promise<string[]> {
  const files = await filesIn(dir);
  return files.filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file));
}

/** The MDX files of a folder and the folders in it. */
const postsIn = async (dir: string) => (await filesIn(dir)).filter((file) => /\.mdx$/.test(file));

async function filesIn(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { recursive: true }).catch(() => []);
  return entries.map((file) => file.split(path.sep).join("/")).sort();
}

async function writeModule(
  folder: string,
  outDir: string,
  file: string,
  item: TemplateItemJson,
  libTargets: Readonly<Record<string, LibTarget>>,
): Promise<void> {
  const source = await readFile(path.join(folder, file), "utf8");
  const target = path.join(outDir, "registry/templates", item.name, file);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(
    target,
    // What people write is copied as it is.
    file.startsWith("content/")
      ? source
      : tidyImports(linkContent(linkTemplateImports(source, item, file, libTargets))),
  );
}

/** Points a glob over the template's `content/` at the project's own, which is at its top. */
const linkContent = (source: string) =>
  source.replace(/(\bimport\.meta\.glob(?:<[^(]*>)?\(\s*["'])(?:\.\.\/)+content\//g, "$1/content/");

/** The paths of an app folder's pages, written as React Router does: `products/[slug]` is `/products/:slug`. */
export function nextRoutes(files: readonly string[]): string[] {
  return files.flatMap((file) => {
    if (!/(?:^|\/)page\.tsx$/.test(file)) return [];
    const segments = file
      .split("/")
      .slice(0, -1)
      // A folder in brackets groups pages without being part of their address.
      .filter((segment) => !/^\(.*\)$/.test(segment))
      .map((segment) => segment.replace(/^\[(\w+)\]$/, ":$1"));
    return [`/${segments.join("/")}`];
  });
}

/** The paths of the route objects in a `routes.tsx`, in order. */
export function routePaths(source: string): string[] {
  return [...source.matchAll(/\bpath:\s*"([^"]*)"/g)].map((match) => match[1] as string);
}

/** The template's Markdown, served as `/r/<name>.md`. */
function templateMarkdown(item: TemplateItemJson, routes: readonly string[]): string {
  return [
    `# ${item.title}`,
    "",
    ...(item.summary ? [item.summary, ""] : []),
    "## Installation",
    "",
    "Start a new app from it, in an empty folder:",
    "",
    "```bash",
    `npx kolamui init -t ${item.name}`,
    "```",
    "",
    "Or add it to an app that already uses Kolam (Next.js App Router, or Vite with React Router):",
    "",
    "```bash",
    `npx kolamui add ${item.name}`,
    "```",
    "",
    "## Routes",
    "",
    ...routes.map((route) => `- \`${route}\``),
    "",
    ...(item.uses?.length
      ? ["## Built from", "", ...[...item.uses].sort().map((name) => `- \`${name}\``), ""]
      : []),
    `See it live: ${siteOrigin}${templatePreviewUrl(item.name)}`,
    "",
  ].join("\n");
}
