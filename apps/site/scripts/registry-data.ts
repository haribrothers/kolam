// Copies the index of the registry this build serves (and the item docs written next to it) into
// a module the site imports, so search, llms.txt and the Markdown pages list the same items on
// every request without reading files at runtime. Runs after the registry build, before Next.js.
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registryFolder } from "../src/lib/registry-items.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));

export const registryDataFile = path.join(siteRoot, ".generated/registry.json");

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const folder = path.join(siteRoot, "public", registryFolder(siteEnvironmentFromEnv(process.env)));
  const index = JSON.parse(await readFile(path.join(folder, "index.json"), "utf8")) as {
    items: unknown[];
  };
  const docs: Record<string, string> = {};
  for (const file of await readdir(folder)) {
    if (file.endsWith(".md"))
      docs[file.slice(0, -3)] = await readFile(path.join(folder, file), "utf8");
  }
  await mkdir(path.dirname(registryDataFile), { recursive: true });
  await writeFile(registryDataFile, `${JSON.stringify({ items: index.items, docs })}\n`);
  console.log(`✔ ${index.items.length} registry items recorded for search and llms.txt`);
}
