#!/usr/bin/env node
// Installed files must already look formatted: a project's formatter and import sorter should leave
// every built registry file and the generated token CSS as they are. Writes them to a scratch folder
// inside the repo (so the repo's Biome settings apply) and runs `biome ci` on it.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const registry = path.join(root, "apps/site/public/r-staging");
const scratch = path.join(root, ".format-check");

if (!existsSync(registry)) {
  console.error("✖ Build the registry first: pnpm registry:build --staging");
  process.exit(1);
}
await rm(scratch, { recursive: true, force: true });
await mkdir(scratch, { recursive: true });
let count = 0;
try {
  for (const name of await readdir(registry)) {
    if (!name.endsWith(".json") || name === "index.json") continue;
    const item = JSON.parse(await readFile(path.join(registry, name), "utf8"));
    for (const file of item.files ?? []) {
      if (!/\.(tsx?|css)$/.test(file.path ?? "")) continue;
      await writeFile(
        path.join(scratch, `${item.name}--${path.basename(file.path)}`),
        file.content,
      );
      count++;
    }
  }
  const tokens = await import(path.join(root, "packages/tokens/dist/index.js"));
  await writeFile(path.join(scratch, "kolam.css"), tokens.generateCss(tokens.tokens));
  await writeFile(
    path.join(scratch, "theme-block.css"),
    `@import "tailwindcss";\n${tokens.generateThemeBlock(tokens.tokens, { theme: "turmeric", style: "inset", density: "compact" })}${tokens.generateScopedThemeBlock(tokens.tokens, "peacock")}`,
  );
  execFileSync("pnpm", ["exec", "biome", "ci", "--vcs-use-ignore-file=false", scratch], {
    cwd: root,
    stdio: "inherit",
  });
  console.log(`✔ ${count} built files and the token CSS are already formatted`);
} catch {
  console.error("✖ Built files would change under the formatter or import sorter (see above).");
  process.exitCode = 1;
} finally {
  await rm(scratch, { recursive: true, force: true });
}
