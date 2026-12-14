import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { effectExportName } from "@kolamui/registry";
import type { RegistryManifest } from "@kolamui/schema";

/**
 * Kolam's component effects (`packages/ui/effects/<name>/`): behaviour added to every component
 * of a kind from outside, such as `ripple`. A folder holds `item.json`, `<name>.ts` and, when the
 * effect draws something, `<name>.css`. Each becomes a registry item of kind `effect`, with a
 * docs page written from its `item.json`.
 */

export interface EffectDoc {
  name: string;
  title: string;
  summary: string;
  version: string;
  status: "internal" | "preview" | "stable" | "deprecated";
  packages: string[];
  /** The `data-slot` hooks it finds components by. */
  targets: string[];
  /** What it does with reduced motion, as a sentence or two. */
  reducedMotion: string;
  /** The engines it needs; left out, every engine. */
  engines?: ("chromium" | "gecko" | "webkit")[];
  /** Which browsers it runs in and what it needs from them, as a sentence or two. */
  browsers: string;
  /** How it works, a paragraph each. Text between backticks is code. */
  howItWorks: string[];
  accessibility: string[];
  keywords: string[];
  /** Files it writes into a project, such as `lib/effects/ripple.ts`. */
  files: string[];
}

interface EffectItemJson extends Omit<EffectDoc, "files" | "keywords" | "status" | "packages"> {
  kind: string;
  status?: EffectDoc["status"];
  packages?: string[];
  meta?: { keywords?: string[]; tags?: string[] };
}

const exists = (file: string) =>
  stat(file).then(
    () => true,
    () => false,
  );

/** The source files of an effect folder: `<name>.ts`, then `<name>.css` when there is one. */
async function sourceFiles(folder: string, name: string): Promise<string[]> {
  const css = (await exists(path.join(folder, `${name}.css`))) ? [`${name}.css`] : [];
  return [`${name}.ts`, ...css];
}

/**
 * Reads every effect folder under `effectsDir` (packages/ui/effects). Fails, naming the item,
 * when one is missing part of its page.
 */
export async function readEffectDocs(effectsDir: string): Promise<EffectDoc[]> {
  let names: string[] = [];
  try {
    names = (await readdir(effectsDir)).sort();
  } catch {
    return [];
  }
  const docs: EffectDoc[] = [];
  const problems: string[] = [];
  for (const name of names) {
    const folder = path.join(effectsDir, name);
    if (!(await stat(folder)).isDirectory()) continue;
    const item = JSON.parse(
      await readFile(path.join(folder, "item.json"), "utf8"),
    ) as EffectItemJson;
    if (item.name !== name) {
      throw new Error(`${folder}/item.json is named ${item.name}; it must match its folder.`);
    }
    if (item.kind !== "effect") {
      throw new Error(
        `${folder}/item.json has kind ${item.kind}; items in effects/ are kind effect.`,
      );
    }
    const missing = [
      ...(item.summary?.trim() ? [] : ["summary"]),
      ...(item.targets?.length ? [] : ["targets"]),
      ...(item.reducedMotion?.trim() ? [] : ["reducedMotion"]),
      ...(item.browsers?.trim() ? [] : ["browsers"]),
      ...(item.howItWorks?.length ? [] : ["howItWorks"]),
      ...(item.accessibility?.length ? [] : ["accessibility"]),
    ];
    if (missing.length > 0) {
      problems.push(`${name}: an effect needs ${missing.join(", ")}`);
      continue;
    }
    docs.push({
      name,
      title: item.title,
      summary: item.summary,
      version: item.version,
      status: item.status ?? "stable",
      packages: [...(item.packages ?? [])].sort(),
      targets: item.targets,
      reducedMotion: item.reducedMotion,
      ...(item.engines?.length ? { engines: item.engines } : {}),
      browsers: item.browsers,
      howItWorks: item.howItWorks,
      accessibility: item.accessibility,
      keywords: item.meta?.keywords ?? [],
      files: (await sourceFiles(folder, name)).map((file) => `lib/effects/${file}`),
    });
  }
  if (problems.length > 0) {
    throw new Error(
      `Effect pages can't be built:\n${problems.map((problem) => `  ${problem}`).join("\n")}`,
    );
  }
  return docs;
}

const tick = (text: string) => `\`${text}\``;

function joinWords(words: string[]): string {
  if (words.length <= 1) return words.join("");
  return `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

/** "Writes lib/effects/ripple.ts and lib/effects/ripple.css, then prints the line to add:" */
export function effectInstallNote(doc: Pick<EffectDoc, "files">, code = (s: string) => s): string {
  return `Writes ${joinWords(doc.files.map(code))}, then prints the line to add:`;
}

/** The code that turns an effect on, as a project's layout writes it. */
export function effectUsage(name: string): string {
  const effect = effectExportName(name);
  return [
    "// app/layout.tsx",
    'import { ThemeProvider } from "@/components/ui/theme-provider"',
    `import { ${effect} } from "@/lib/effects/${name}"`,
    "",
    `<ThemeProvider effects={[${effect}]}>`,
    "  {children}",
    "</ThemeProvider>",
  ].join("\n");
}

/** The line `kolam add` prints for an effect, with its code marked as code. */
export function effectPrintedLine(name: string, code = (s: string) => s): string {
  const effect = effectExportName(name);
  return `Pass ${effect} to ThemeProvider: ${code(`<ThemeProvider effects={[${effect}]}>`)}.`;
}

/** An effect of one's own, as `defineEffect` takes it: the outline of ripple. */
export const writeYourOwn = [
  'import { defineEffect } from "@kolamui/motion"',
  "",
  "export const ripple = defineEffect({",
  '  id: "ripple",',
  '  name: "Ripple",',
  '  description: "Ink spreads from where you press a button.",',
  '  reducedMotion: "none",',
  "  install() {",
  '    // listen for presses on [data-slot="button"] …',
  "    return () => { /* remove listeners and ink */ }",
  "  },",
  "})",
].join("\n");

/** The sentences under "Write your own", the same on every effect's page. */
export const writeYourOwnLead =
  "Component effects are made with `defineEffect`. `install` runs when the effect is passed to `ThemeProvider` and returns its own clean-up.";
export const writeYourOwnNote =
  "If no component in your project has the `data-slot` an effect looks for, it does nothing and `kolam check` warns.";

/**
 * An effect page's Markdown: summary, install command, how it works, its reduced-motion form,
 * browsers, how to write one and accessibility. The registry serves it as `/r/<name>.md`.
 */
export function effectMarkdown(doc: EffectDoc): string {
  return [
    `# ${doc.title}`,
    "",
    doc.summary,
    "",
    "```tsx",
    effectUsage(doc.name),
    "```",
    "",
    "## Installation",
    "",
    "```bash",
    `npx kolamui add ${doc.name}`,
    "```",
    "",
    `${effectInstallNote(doc, tick)} ${effectPrintedLine(doc.name, tick)}`,
    "",
    "## How it works",
    "",
    ...doc.howItWorks.flatMap((paragraph) => [paragraph, ""]),
    "## Reduced motion",
    "",
    doc.reducedMotion,
    "",
    "## Browsers",
    "",
    doc.browsers,
    "",
    "## Write your own",
    "",
    writeYourOwnLead,
    "",
    "```ts",
    writeYourOwn,
    "```",
    "",
    writeYourOwnNote,
    "",
    "## Accessibility",
    "",
    ...doc.accessibility.map((note) => `- ${note}`),
    "",
  ].join("\n");
}

/**
 * Writes each effect into the registry source project (`registry/effects/<name>.ts` and its CSS,
 * with its docs) and returns the items. The site's gallery and search read `meta`: the family
 * every component effect is in, and its reduced-motion form. An effect has no props, so no controls.
 */
export async function writeEffectItems(
  effectsDir: string,
  outDir: string,
): Promise<RegistryManifest["items"]> {
  const items: RegistryManifest["items"] = [];
  for (const doc of await readEffectDocs(effectsDir)) {
    const folder = path.join(effectsDir, doc.name);
    const files: string[] = [];
    await mkdir(path.join(outDir, "registry/effects"), { recursive: true });
    for (const file of await sourceFiles(folder, doc.name)) {
      const target = `registry/effects/${file}`;
      await writeFile(path.join(outDir, target), await readFile(path.join(folder, file), "utf8"));
      files.push(target);
    }
    await mkdir(path.join(outDir, "docs"), { recursive: true });
    await writeFile(path.join(outDir, `docs/${doc.name}.md`), effectMarkdown(doc));
    items.push({
      name: doc.name,
      kind: "effect",
      version: doc.version,
      title: doc.title,
      status: doc.status,
      summary: doc.summary,
      ...(doc.packages.length ? { packages: doc.packages } : {}),
      files,
      targets: doc.targets,
      reducedMotion: doc.reducedMotion,
      ...(doc.engines ? { engines: doc.engines } : {}),
      docs: `docs/${doc.name}.md`,
      meta: {
        family: "component-effects",
        tags: [],
        reducedMotion: doc.reducedMotion,
        controls: [],
        keywords: doc.keywords,
      },
    });
  }
  return items;
}
