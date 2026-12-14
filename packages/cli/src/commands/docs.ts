import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { defaultTarget, directoryFiles, KolamError } from "@kolamui/registry";
import { isThemeTokens, type ManifestItem, type RegistryManifest } from "@kolamui/schema";
import { previewStates } from "../author/preview";
import { loadRegistryProject, manifestFile } from "../author/project";
import { type ExportDoc, loadTypeScript, propsTable, readExports } from "../author/props";
import type { Context } from "../context";

const folders: Record<string, string> = {
  ui: "components/ui",
  components: "components",
  hooks: "hooks",
  lib: "lib",
  public: "public",
};

const start = (name: string) => `{/* kolam:generated ${name} */}`;
const end = "{/* kolam:generated end */}";

/** Replaces a generated block, or returns undefined when the page doesn't have it. */
function replaceBlock(page: string, name: string, body: string): string | undefined {
  const from = page.indexOf(start(name));
  if (from === -1) return undefined;
  const to = page.indexOf(end, from);
  if (to === -1) return undefined;
  return `${page.slice(0, from)}${start(name)}\n${body}\n${page.slice(to)}`;
}

function filesOf(item: ManifestItem): string[] {
  return (item.files ?? []).map((entry) => {
    const spec = typeof entry === "string" ? { path: entry } : entry;
    const target = ("target" in spec && spec.target) || defaultTarget(item.kind, spec.path);
    const folder =
      item.kind === "block" && target === "components"
        ? `components/blocks/${item.name}`
        : (folders[target] ?? target);
    return `${folder}/${path.posix.basename(spec.path)}`;
  });
}

/** The item's first TypeScript source file, globs expanded, read for its exports. */
async function mainFile(root: string, item: ManifestItem): Promise<string | undefined> {
  const files = directoryFiles(root);
  for (const entry of item.files ?? []) {
    const pattern = typeof entry === "string" ? entry : entry.path;
    const found = (await files.expand(pattern)).find((file) => /\.tsx?$/.test(file));
    if (found) return found;
  }
  return undefined;
}

function installBlock(manifest: RegistryManifest, item: ManifestItem): string {
  const files = filesOf(item).filter((file) => !/[*?[\]{}]/.test(file));
  const uses = item.uses ?? [];
  const adds = files.length > 0 ? `Adds ${files.join(" and ")}` : "Adds the item";
  const missing = uses.length > 0 ? ` and, if missing, ${uses.join(" and ")}` : "";
  return [
    "```bash",
    `npx kolamui add @${manifest.name}/${item.name}`,
    "```",
    "",
    `${adds}${missing}.`,
  ].join("\n");
}

function apiBlock(item: ManifestItem, exports: ExportDoc[]): string {
  if (item.kind === "theme") {
    const themed = item.tokens && isThemeTokens(item.tokens) ? item.tokens : undefined;
    const light = themed?.light ?? {};
    const dark = themed?.dark ?? {};
    const names = [...new Set([...Object.keys(light), ...Object.keys(dark)])];
    return [
      "| Token | Light | Dark |",
      "| --- | --- | --- |",
      ...names.map(
        (name) => `| \`${name}\` | \`${light[name] ?? "—"}\` | \`${dark[name] ?? "—"}\` |`,
      ),
    ].join("\n");
  }
  const components = exports.filter((doc) => doc.kind === "component");
  const functions = exports.filter((doc) => doc.kind === "function");
  const parts: string[] = [];
  for (const doc of components) {
    if (components.length > 1) parts.push(`### ${doc.name}`, "");
    parts.push(propsTable(doc.props), "");
  }
  for (const doc of functions) parts.push("```ts", doc.signature ?? doc.name, "```", "");
  return parts.join("\n").trim() || "This item exports no components or functions.";
}

function newPage(item: ManifestItem, blocks: Record<string, string>) {
  const heading =
    item.kind === "theme"
      ? "Tokens"
      : item.kind === "component" || item.kind === "block"
        ? "Props"
        : "API";
  return [
    "---",
    `title: ${item.title}`,
    ...(item.summary ? [`description: ${item.summary}`] : []),
    `release: ${item.status ?? "stable"}`,
    "---",
    "",
    `# ${item.title}`,
    "",
    item.summary ?? "",
    "",
    "## Installation",
    "",
    start("installation"),
    blocks.installation,
    end,
    "",
    "## Examples",
    "",
    start("examples"),
    blocks.examples,
    end,
    "",
    `## ${heading}`,
    "",
    start("props"),
    blocks.props,
    end,
    "",
    "## Accessibility",
    "",
    "- Focus: say where focus goes and how it is shown.",
    "- Keyboard: list the keys and what they do.",
    "- Names: say how each control is named for screen readers.",
    "- Reduced motion: say what changes when reduced motion is on.",
    "",
  ].join("\n");
}

/**
 * `kolam docs`: a docs page per item in the layout of Kolam's component pages (installation,
 * examples, props, accessibility), with the props table read from the item's TypeScript types.
 * Generated blocks are refreshed on each run; everything else on the page is kept.
 */
export async function docs(ctx: Context): Promise<unknown> {
  const { out } = ctx;
  const project = await loadRegistryProject(ctx.cwd);
  const manifest = project.manifest;
  if (!manifest) {
    throw new KolamError(
      "E_VALIDATION",
      "kolam-registry.json has errors. Run npx kolamui check to see them.",
    );
  }
  const needsTypes = manifest.items.some((item) => item.kind !== "theme");
  const ts = needsTypes ? loadTypeScript(project.root) : undefined;
  const raw = project.raw as { items: Record<string, unknown>[] };
  let linked = false;
  const pages: { name: string; path: string; props: number }[] = [];

  for (const [index, item] of manifest.items.entries()) {
    const docsPath = item.docs ?? `docs/${item.name}.mdx`;
    const main = await mainFile(project.root, item);
    const exports = ts && main ? readExports(ts, project.root, path.join(project.root, main)) : [];
    const states = await previewStates(project.root, item.name);
    const blocks: Record<string, string> = {
      installation: installBlock(manifest, item),
      examples:
        states.length > 0
          ? `States shown in kolam dev: ${states.join(", ")}. See previews/${item.name}.preview.tsx.`
          : `Add previews/${item.name}.preview.tsx to show this item's states in kolam dev.`,
      props: apiBlock(item, exports),
    };
    const file = path.join(project.root, docsPath);
    const existing = await readFile(file, "utf8").catch(() => undefined);
    let page = existing ?? newPage(item, blocks);
    if (existing !== undefined) {
      for (const [name, body] of Object.entries(blocks)) {
        page = replaceBlock(page, name, body) ?? page;
      }
    }
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, page);
    if (!item.docs && raw.items[index]) {
      raw.items[index].docs = docsPath;
      linked = true;
    }
    const props = exports.reduce((n, doc) => n + doc.props.length, 0);
    pages.push({ name: item.name, path: docsPath, props });
    const detail =
      item.kind === "theme"
        ? `${Object.keys(item.tokens && isThemeTokens(item.tokens) ? item.tokens.light : {}).length} tokens`
        : `${props} ${props === 1 ? "prop" : "props"}`;
    out.ok(`${item.name} → ${docsPath} · ${detail}`);
  }
  if (linked) {
    await writeFile(path.join(project.root, manifestFile), `${JSON.stringify(raw, null, 2)}\n`);
    out.line(`Linked the new pages in ${manifestFile}, so kolam build ships them.`);
  }
  if (!out.json) out.line(`Docs for ${pages.length} ${pages.length === 1 ? "item" : "items"}.`);
  return { pages };
}
