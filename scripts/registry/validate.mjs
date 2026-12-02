#!/usr/bin/env node
// Checks every file of the built registry against the published schemas.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registryIndex, registryItem } from "@kolamui/schema";

const publicDir = fileURLToPath(new URL("../../apps/site/public/", import.meta.url));
let checked = 0;
const problems = [];
for (const folder of ["r", "r-staging"]) {
  const dir = path.join(publicDir, folder);
  const files = await readdir(dir, { recursive: true }).catch(() => []);
  for (const file of files.filter((f) => f.endsWith(".json"))) {
    const data = JSON.parse(await readFile(path.join(dir, file), "utf8"));
    const schema = path.basename(file) === "index.json" ? registryIndex : registryItem;
    const result = schema.safeParse(data);
    checked++;
    if (!result.success) problems.push(`${folder}/${file}: ${result.error.message}`);
  }
}
if (checked === 0)
  problems.push("No registry files found. Run pnpm registry:build --staging first.");
if (problems.length > 0) {
  console.error(`✖ ${problems.join("\n✖ ")}`);
  process.exit(1);
}
console.log(`✔ ${checked} registry files match the schemas`);
