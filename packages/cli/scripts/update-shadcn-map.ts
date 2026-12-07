// Refreshes the generated fields of migrate/shadcn-map.json: for each shadcn/ui component, the
// hashes of every published version of its file (one per style), the line fingerprint of the
// newest version, and the exports the Kolam item lacks. The hand-written fields (kolam, exports,
// props, packages, packageImports) are kept. Maintainers run it after a shadcn/ui release and
// commit the result; the CLI itself only reads the bundled table and never fetches it.
//
//   pnpm registry:build --staging
//   node packages/cli/scripts/update-shadcn-map.ts
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { componentHash, fingerprint } from "../src/migrate/shadcn/hash.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const mapFile = fileURLToPath(new URL("../migrate/shadcn-map.json", import.meta.url));
const staging = path.join(root, "apps/site/public/r-staging");
const newest = "new-york-v4";
const styles = [
  newest,
  "new-york",
  "default",
  ...["vega", "nova", "maia", "lyra", "mira"].flatMap((s) => [`radix-${s}`, `base-${s}`]),
];

interface Entry {
  kolam: string | null;
  exports?: Record<string, string>;
  hashes?: string[];
  /** Line hashes of the newest version, space-separated. */
  lines?: string;
  missing?: string[];
}

const exportsOf = (source: string): Set<string> => {
  const names = new Set<string>();
  for (const m of source.matchAll(/export\s+(?:async\s+)?(?:const|function|class)\s+(\w+)/g))
    names.add(m[1] as string);
  for (const m of source.matchAll(/export\s*\{([^}]*)\}/g)) {
    for (const part of (m[1] as string).split(",")) {
      const name = part
        .trim()
        .replace(/^type\s+/, "")
        .split(/\s+as\s+/)
        .pop();
      if (name) names.add(name);
    }
  }
  return names;
};

async function mainFile(style: string, name: string): Promise<string | null> {
  const response = await fetch(`https://ui.shadcn.com/r/styles/${style}/${name}.json`);
  if (!response.ok) return null;
  const item = (await response.json()) as { files?: { type?: string; content?: string }[] };
  return item.files?.find((f) => f.type === "registry:ui")?.content ?? null;
}

const map = JSON.parse(await readFile(mapFile, "utf8")) as {
  components: Record<string, Entry>;
};
for (const [name, entry] of Object.entries(map.components)) {
  const hashes = new Set<string>();
  let current: string | null = null;
  for (const style of styles) {
    const source = await mainFile(style, name);
    if (!source) continue;
    hashes.add(componentHash(source));
    if (style === newest) current = source;
  }
  entry.hashes = [...hashes].sort();
  if (current) entry.lines = fingerprint(current).join(" ");
  delete entry.missing;
  if (current && entry.kolam) {
    const item = JSON.parse(await readFile(path.join(staging, `${entry.kolam}.json`), "utf8")) as {
      files: { content: string }[];
    };
    const kolam = exportsOf(item.files.map((f) => f.content).join("\n"));
    const missing = [...exportsOf(current)]
      .filter((n) => !/(?:Variants|Style|Portal|Overlay)$/.test(n))
      .filter((n) => !kolam.has(entry.exports?.[n] ?? n));
    if (missing.length > 0) entry.missing = missing.sort();
  }
  console.log(`${name}: ${entry.hashes.length} versions`);
}
await writeFile(mapFile, `${JSON.stringify(map, null, 2)}\n`);
