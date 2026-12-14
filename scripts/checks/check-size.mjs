#!/usr/bin/env node
// Every core component adds at most 6 kB (minified and gzipped) to an app on its own, and chart and
// data-table at most 8 kB (NFR-PERF-01). Only its own code counts: React, the primitive libraries,
// the runtime packages kolam init installs in every project (clsx, tailwind-merge,
// tailwind-variants), other Kolam items it imports and other npm
// packages it declares are left out. The font packages init installs for the theme are loaded by
// the project's CSS, never imported by a component, so they never reach a measured bundle.
// Measures each built item file and each Radix variant from the staging registry with size-limit,
// and the published runtime packages against their own budgets.
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import esbuildPlugin from "@size-limit/esbuild";
import filePlugin from "@size-limit/file";
import sizeLimit from "size-limit";

const root = fileURLToPath(new URL("../../", import.meta.url));
const registryDir = path.join(root, "apps/site/public/r-staging");
const limit = 6 * 1024;
// The data components bundle sorting, filtering, virtualisation or chart layout, so they get 8 kB.
const dataComponentLimit = 8 * 1024;
const dataComponents = new Set(["chart", "data-table"]);
const external = [
  "react",
  "react-dom",
  "react/*",
  "react-dom/*",
  "@base-ui/react",
  "@base-ui/react/*",
  "radix-ui",
  "clsx",
  "tailwind-merge",
  "tailwind-variants",
  "@/*",
];

// Published runtime packages, measured from their build. @kolamui/motion's entry stays within 4 kB,
// and each subpath adds at most 2 kB to it (measured with the entry, less the entry on its own);
// Motion (motion.dev) loads on demand, so it is left out.
const motionDist = path.join(root, "packages/motion/dist");
const motionIgnore = ["react", "react-dom", "react/*", "motion"];
const packageChecks = [
  {
    name: "@kolamui/motion",
    files: [path.join(motionDist, "index.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 4 * 1024,
  },
  {
    name: "@kolamui/motion/presence",
    files: [path.join(motionDist, "index.js"), path.join(motionDist, "presence.js")],
    ignore: motionIgnore,
    gzip: true,
    budget: 2 * 1024,
    more: "@kolamui/motion",
  },
  {
    // The avatar art generator ships with the Avatar component, so it stays within 3 kB.
    name: "@kolamui/icons/avatar",
    files: [path.join(root, "packages/icons/dist/avatar.js")],
    ignore: [],
    gzip: true,
    budget: 3 * 1024,
  },
];

const index = JSON.parse(await readFile(path.join(registryDir, "index.json"), "utf8"));
// Inside packages/ui so the bundler finds the packages the items import.
const work = path.join(root, "packages/ui/.size");
await rm(work, { recursive: true, force: true });
const checks = [];
try {
  for (const entry of index.items.filter((item) => item.kind === "component")) {
    const item = JSON.parse(await readFile(path.join(registryDir, `${entry.name}.json`), "utf8"));
    const variants = [
      ["base-ui", item.files],
      ...(item.variants?.radix ? [["radix", item.variants.radix.files]] : []),
    ];
    for (const [variant, files] of variants) {
      const main = files.find((f) => /\.[jt]sx?$/.test(f.path));
      if (!main) continue;
      const file = path.join(work, entry.name, `${variant}.tsx`);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, main.content);
      const declared = item.packages ?? [];
      checks.push({
        name: `${entry.name} (${variant})`,
        files: [file],
        ignore: [...external, ...declared],
        gzip: true,
        ...(dataComponents.has(entry.name) ? { budget: dataComponentLimit } : {}),
      });
    }
  }
  const componentCount = checks.length;
  for (const pkg of packageChecks) checks.push(pkg);
  const results = await sizeLimit([esbuildPlugin, filePlugin], { checks, cwd: root });
  const over = [];
  results.forEach((result, i) => {
    const check = checks[i];
    const budget = check.budget ?? limit;
    // A subpath counts only what it adds to the entry it is measured with.
    const base = check.more ? results[checks.findIndex((c) => c.name === check.more)].size : 0;
    const size = result.size - base;
    const kb = `${check.more ? "+" : ""}${(size / 1024).toFixed(2)}`;
    if (size > budget) over.push(`${check.name}: ${kb} kB of ${budget / 1024} kB`);
    else if (process.argv.includes("--verbose")) console.log(`  ${check.name}: ${kb} kB`);
  });
  if (over.length > 0) {
    console.error(`✖ Over budget:\n${over.map((o) => `  ${o}`).join("\n")}`);
    process.exitCode = 1;
  } else {
    console.log(
      `✔ ${componentCount} component files are within 6 kB each (8 kB for chart and data-table)`,
    );
    console.log(`✔ ${packageChecks.map((p) => p.name).join(", ")} within budget`);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
