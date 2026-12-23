#!/usr/bin/env node
// Writes the CLI's version into each starter's kolam.json, as `kolam init` does. It runs with
// `pnpm version-packages`, so a starter always names the CLI version it is released with.
//
// Usage: node scripts/templates/set-version.mjs

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const { version } = JSON.parse(readFileSync(`${root}packages/cli/package.json`, "utf8"));

for (const name of readdirSync(`${root}templates`)) {
  const file = `${root}templates/${name}/kolam.json`;
  const { $schema, kolam: _, ...settings } = JSON.parse(readFileSync(file, "utf8"));
  writeFileSync(file, `${JSON.stringify({ $schema, kolam: version, ...settings }, null, 2)}\n`);
}
