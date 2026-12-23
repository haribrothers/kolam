import { z } from "../zod.ts";

/**
 * A playground sandbox: the files a person edits (App.tsx, the components under components/ui,
 * globals.css and kolam.json), the primitives and theme they picked, and the registry items it
 * holds. Built from the registry's items exactly as `kolam add` would write them.
 */

export type Primitives = "base-ui" | "radix";

export const primitivesOptions: readonly { value: Primitives; label: string }[] = [
  { value: "base-ui", label: "Base UI" },
  { value: "radix", label: "Radix" },
];

export const sandboxName = "untitled-sandbox";

export type SandboxFiles = Record<string, string>;

export interface Sandbox {
  primitives: Primitives;
  theme: string;
  /** Every registry item the sandbox holds, `uses` included, in the order they were added. */
  items: string[];
  /** Path → content, such as `components/ui/button.tsx`. */
  files: SandboxFiles;
}

const builtFile = z.object({
  path: z.string().min(1).max(200),
  target: z.string().optional(),
  content: z.string().max(400_000),
});

/** The fields of a registry item the playground reads, checked before anything is used. */
export const playgroundItem = z.object({
  name: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  kind: z.string(),
  title: z.string(),
  pro: z.boolean().optional(),
  packages: z.array(z.string()).optional(),
  primitivePackages: z
    .object({ "base-ui": z.array(z.string()).optional(), radix: z.array(z.string()).optional() })
    .optional(),
  uses: z.array(z.string()).optional(),
  files: z.array(builtFile),
  variants: z.object({ radix: z.object({ files: z.array(builtFile) }).optional() }).optional(),
});
export type PlaygroundItem = z.infer<typeof playgroundItem>;

/** The App.tsx a new sandbox opens with. */
export const starterApp = `import { Button } from "@/components/ui/button"
import { Field } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export default function App() {
  return (
    <div className="grid min-h-svh place-items-center bg-surface">
      <form className="w-90 space-y-4 rounded-xl border bg-background p-6">
        <h1 className="text-lg font-semibold">Join the waitlist</h1>
        <Field label="Email">
          <Input type="email" placeholder="you@company.com" />
        </Field>
        <Button className="w-full">Join waitlist</Button>
      </form>
    </div>
  )
}
`;

/** Plain styles for the page itself, after the theme: borders and text in the theme's colours. */
const baseLayer = `
@layer base {
  * {
    border-color: var(--color-border);
  }
  body {
    background-color: var(--color-background);
    color: var(--color-foreground);
  }
}
`;

/** A sandbox's globals.css for a theme block: Tailwind, the theme, then the page's base styles. */
export function themeStylesheet(themeBlock: string): string {
  return `@import "tailwindcss";\n\n${themeBlock.trimEnd()}\n${baseLayer}`;
}

const themeStart = /\/\* kolam:theme ([\w:-]+) \*\//;
const themeEnd = "/* kolam:theme end */";

/** Where the theme block `kolam init` writes sits in a CSS file, from its start and end comments. */
export function findThemeBlock(css: string): { theme: string; start: number; end: number } | null {
  const start = themeStart.exec(css);
  if (!start || start[1] === "end") return null;
  const end = css.indexOf(themeEnd, start.index);
  if (end === -1) return null;
  return { theme: start[1] as string, start: start.index, end: end + themeEnd.length };
}

/**
 * Puts another theme's block into a globals.css: the old block is replaced and everything around
 * it is kept. A file without a block gets the new one right after Tailwind's import.
 */
export function replaceThemeBlock(css: string, themeCss: string): string {
  const incoming = findThemeBlock(themeCss);
  if (!incoming) return css;
  const block = themeCss.slice(incoming.start, incoming.end);
  const current = findThemeBlock(css);
  if (current) return `${css.slice(0, current.start)}${block}${css.slice(current.end)}`;
  const tailwind = /@import\s+["']tailwindcss["'][^\n]*\n?/.exec(css);
  const at = tailwind ? tailwind.index + tailwind[0].length : 0;
  return `${css.slice(0, at)}${at > 0 ? "\n" : ""}${block}\n${css.slice(at)}`;
}

/** The kolam.json of a sandbox, as `kolam init` writes it for a project at the sandbox's root. */
export function kolamJson(primitives: Primitives, theme: string): string {
  return `${JSON.stringify(
    {
      $schema: "https://kolamui.com/schema.json",
      style: "flat",
      primitives,
      theme,
      iconLibrary: "lucide",
      rsc: false,
      tailwind: { css: "globals.css" },
      aliases: { ui: "@/components/ui", lib: "@/lib" },
    },
    null,
    2,
  )}\n`;
}

/** Changes keys of a kolam.json, keeping the rest; a file that isn't valid JSON is written anew. */
export function updateKolamJson(
  text: string | undefined,
  change: { primitives: Primitives; theme: string },
): string {
  try {
    const parsed: unknown = JSON.parse(text ?? "");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return `${JSON.stringify({ ...parsed, ...change }, null, 2)}\n`;
    }
  } catch {
    // Written anew below.
  }
  return kolamJson(change.primitives, change.theme);
}

/** Where a built file goes in the sandbox: `ui` files under components/ui, `lib` files under lib. */
export function installPath(file: { path: string; target?: string | undefined }): string {
  const name = file.path.replace(/^\/+/, "");
  if (file.target === "ui") return `components/ui/${name}`;
  if (file.target === "lib") return `lib/${name}`;
  return name;
}

/** An item's files for the chosen primitives: the Radix variant when it has one. */
export function itemFiles(item: PlaygroundItem, primitives: Primitives): SandboxFiles {
  const files =
    primitives === "radix" && item.variants?.radix ? item.variants.radix.files : item.files;
  return Object.fromEntries(files.map((file) => [installPath(file), file.content]));
}

/** Items named in `uses` by plain name; references to other registries are not followed. */
export function usedNames(item: PlaygroundItem): string[] {
  return (item.uses ?? []).filter((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name));
}

/**
 * The items to add for some names: each one, then everything its `uses` names, each once, in the
 * order they are met. Items the sandbox already holds are skipped, with what they use.
 */
export async function resolveItems(
  names: readonly string[],
  load: (name: string) => Promise<PlaygroundItem>,
  have: readonly string[] = [],
): Promise<PlaygroundItem[]> {
  const found: PlaygroundItem[] = [];
  const seen = new Set(have);
  const visit = async (name: string) => {
    if (seen.has(name)) return;
    seen.add(name);
    const item = await load(name);
    if (item.pro) throw new Error(`${item.title} isn't offered in the playground.`);
    found.push(item);
    for (const used of usedNames(item)) await visit(used);
  };
  for (const name of names) await visit(name);
  return found;
}

/** A new sandbox: the starter App.tsx, the items' files, the theme's globals.css and kolam.json. */
export function buildSandbox(options: {
  items: readonly PlaygroundItem[];
  primitives: Primitives;
  theme: string;
  themeCss: string;
  app?: string;
}): Sandbox {
  const files: SandboxFiles = { "App.tsx": options.app ?? starterApp };
  for (const item of options.items) Object.assign(files, itemFiles(item, options.primitives));
  files["globals.css"] = options.themeCss;
  files["kolam.json"] = kolamJson(options.primitives, options.theme);
  return {
    primitives: options.primitives,
    theme: options.theme,
    items: options.items.map((item) => item.name),
    files,
  };
}

/**
 * Adds items to a sandbox. A file already there is kept as it is, so an edited component is never
 * overwritten by adding something that uses it.
 */
export function addItems(sandbox: Sandbox, items: readonly PlaygroundItem[]): Sandbox {
  const files = { ...sandbox.files };
  for (const item of items) {
    for (const [file, content] of Object.entries(itemFiles(item, sandbox.primitives))) {
      if (!(file in files)) files[file] = content;
    }
  }
  const names = [...sandbox.items];
  for (const item of items) if (!names.includes(item.name)) names.push(item.name);
  return { ...sandbox, items: names, files };
}

/** The item files that differ from the registry's copy for the sandbox's primitives. */
export function editedItemFiles(sandbox: Sandbox, items: readonly PlaygroundItem[]): string[] {
  const edited: string[] = [];
  for (const item of items) {
    if (!sandbox.items.includes(item.name)) continue;
    for (const [file, content] of Object.entries(itemFiles(item, sandbox.primitives))) {
      if (file in sandbox.files && sandbox.files[file] !== content) edited.push(file);
    }
  }
  return edited;
}

/**
 * Swaps every item file for its variant in the other primitives and records the choice in
 * kolam.json. App.tsx and every other file the person wrote stay as they are.
 */
export function switchPrimitives(
  sandbox: Sandbox,
  items: readonly PlaygroundItem[],
  primitives: Primitives,
): Sandbox {
  const files = { ...sandbox.files };
  for (const item of items) {
    if (!sandbox.items.includes(item.name)) continue;
    const before = itemFiles(item, sandbox.primitives);
    for (const file of Object.keys(before)) delete files[file];
    Object.assign(files, itemFiles(item, primitives));
  }
  files["kolam.json"] = updateKolamJson(files["kolam.json"], { primitives, theme: sandbox.theme });
  return { ...sandbox, primitives, files };
}

/** Puts a theme's tokens into globals.css and its id into kolam.json. */
export function switchTheme(sandbox: Sandbox, theme: string, themeCss: string): Sandbox {
  const current = sandbox.files["globals.css"];
  const files = {
    ...sandbox.files,
    "globals.css": current === undefined ? themeCss : replaceThemeBlock(current, themeCss),
    "kolam.json": updateKolamJson(sandbox.files["kolam.json"], {
      primitives: sandbox.primitives,
      theme,
    }),
  };
  return { ...sandbox, theme, files };
}

/** `three@^0.188.0` is `three`: the playground has its own list of versions. */
export const packageName = (spec: string): string => spec.replace(/(?<=.)@.*$/, "");

/** The npm packages the sandbox's items need: every variant's packages plus the chosen primitive's. */
export function itemPackages(items: readonly PlaygroundItem[], primitives: Primitives): string[] {
  const packages = new Set<string>();
  for (const item of items) {
    for (const spec of [...(item.packages ?? []), ...(item.primitivePackages?.[primitives] ?? [])])
      packages.add(packageName(spec));
  }
  return [...packages].sort();
}

/** The font stylesheets a globals.css imports, such as `@fontsource-variable/geist`. */
export function fontImports(css: string): string[] {
  return [...css.matchAll(/^@import\s+["'](@fontsource[^"']*)["'];?\s*$/gm)].map(
    (match) => match[1] as string,
  );
}

/** The order the file tree lists a sandbox's files in: App.tsx, folders, then the rest. */
export function sortedPaths(files: SandboxFiles): string[] {
  const rank = (file: string) => (file === "App.tsx" ? 0 : file.includes("/") ? 1 : 2);
  return Object.keys(files).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
}
