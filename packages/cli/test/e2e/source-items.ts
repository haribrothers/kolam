import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll } from "vitest";
import { project, readJson, type TestItem } from "./support";

export interface SourceItem {
  name: string;
  kind: string;
  version: string;
  status?: TestItem["status"];
  uses?: string[];
  packages?: string[];
  primitives?: ("base-ui" | "radix")[];
  primitivePackages?: Record<string, string[]>;
  files: (string | { path: string; target: string })[];
  variants?: { radix?: { files: string[] } };
}

let out: string;
let manifest: { items: SourceItem[] };

/** Kolam's own items, once `buildSourceItems` has run. */
export const sourceItems = (): SourceItem[] => manifest.items;

// Kolam's own items, built from packages/ui the way the Kolam registry builds them. The registry
// build is a private workspace package, loaded by path so the CLI's type-check leaves it alone.
export const buildSourceItems = () =>
  beforeAll(async () => {
    out = await mkdtemp(path.join(tmpdir(), "kolam-blocks-source-"));
    const build = new URL("../../../registry-build/src/kolam-items.ts", import.meta.url).href;
    const { writeSourceProject } = (await import(/* @vite-ignore */ build)) as {
      writeSourceProject(uiSrc: string, outDir: string): Promise<{ items: SourceItem[] }>;
    };
    manifest = await writeSourceProject(
      fileURLToPath(new URL("../../../ui/src", import.meta.url)),
      out,
    );
    return () => rm(out, { recursive: true, force: true });
  }, 120_000);

/** A file list with each `folder/*` glob spelled out. */
async function expand(files: string[]): Promise<string[]> {
  const all: string[] = [];
  for (const file of files) {
    if (!file.endsWith("/*")) {
      all.push(file);
      continue;
    }
    const folder = file.slice(0, -2);
    for (const name of (await readdir(path.join(out, folder))).sort()) {
      all.push(`${folder}/${name}`);
    }
  }
  return all;
}

/** The item, everything it uses and everything those use, as test registry items. */
export async function withUses(name: string): Promise<TestItem[]> {
  const byName = new Map(manifest.items.map((item) => [item.name, item]));
  const wanted = new Set<string>();
  const visit = (next: string) => {
    if (wanted.has(next)) return;
    const item = byName.get(next);
    if (!item) throw new Error(`no item ${next}`);
    wanted.add(next);
    for (const used of item.uses ?? []) visit(used);
  };
  visit(name);
  const read = async (files: string[]) =>
    Object.fromEntries(
      await Promise.all(
        files.map(async (file) => [file, await readFile(path.join(out, file), "utf8")] as const),
      ),
    );
  const items: TestItem[] = [];
  for (const itemName of wanted) {
    const item = byName.get(itemName) as SourceItem;
    const files = await expand(
      item.files.map((file) => (typeof file === "string" ? file : file.path)),
    );
    const first = item.files[0];
    const target = typeof first === "object" ? first.target : undefined;
    items.push({
      name: item.name,
      kind: item.kind as TestItem["kind"],
      version: item.version,
      status: item.status,
      ...(item.uses ? { uses: item.uses } : {}),
      ...(item.packages ? { packages: item.packages } : {}),
      ...(item.primitives ? { primitives: item.primitives } : {}),
      ...(item.primitivePackages ? { primitivePackages: item.primitivePackages } : {}),
      ...(target ? { target } : {}),
      files: await read(files),
      ...(item.variants?.radix ? { radixFiles: await read(item.variants.radix.files) } : {}),
    });
  }
  return items;
}

/** A Next.js project set up with kolam init that doesn't have the block's packages yet. */
export async function setUp(drop: string[]) {
  const dir = await project("next-app");
  const pkg = await readJson(path.join(dir, "package.json"));
  for (const name of drop) delete pkg.dependencies[name];
  await writeFile(path.join(dir, "package.json"), JSON.stringify(pkg, null, 2));
  await writeFile(
    path.join(dir, "kolam.json"),
    JSON.stringify({ tailwind: { css: "src/app/globals.css" }, rsc: true }, null, 2),
  );
  return dir;
}
