#!/usr/bin/env node
// Fails when component source has a raw colour, px radius or ms duration where a token belongs,
// naming each file and line. Covers every source file of packages/ui (its component effects
// included) except its tests, the motion
// presets in packages/motion, the site's internal system sheets and the site shell (header,
// footer, docs and legal pages); paths given as arguments are scanned instead. In packages/ui a
// raw border width, box-shadow or backdrop filter fails too: components read those from component
// and look tokens, so a look restyles them.
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRawValues } from "@kolamui/registry";

const root = fileURLToPath(new URL("../../", import.meta.url));
const defaults = [
  "packages/ui/src",
  "packages/ui/lib",
  "packages/ui/system",
  "packages/ui/states",
  "packages/ui/effects",
  "packages/ui/blocks",
  "packages/motion/src",
  "apps/site/src/app/system",
  "apps/site/src/app/(site)",
  "apps/site/src/app/not-found.tsx",
  "apps/site/src/app/playground",
  "apps/site/src/app/globals.css",
  "apps/site/src/components",
].map((dir) => path.join(root, dir));
const given = process.argv.slice(2).map((p) => path.resolve(p));
const scanned = given.length > 0 ? given : defaults;
const isSource = (name) => /\.(tsx?|css)$/.test(name) && !/\.test\.tsx?$/.test(name);
const components = path.join(root, "packages/ui") + path.sep;

async function* sourceFiles(entry) {
  let info;
  try {
    info = await stat(entry);
  } catch {
    return;
  }
  if (info.isFile()) {
    if (isSource(entry)) yield entry;
    return;
  }
  for (const child of await readdir(entry, { withFileTypes: true })) {
    yield* sourceFiles(path.join(entry, child.name));
  }
}

const findings = [];
for (const entry of scanned) {
  for await (const file of sourceFiles(entry)) {
    const surfaces = file.startsWith(components);
    for (const f of findRawValues(await readFile(file, "utf8"), { surfaces })) {
      findings.push(
        `${path.relative(process.cwd(), file)}:${f.line}:${f.column}  raw ${f.kind} ${f.text}`,
      );
    }
  }
}

if (findings.length > 0) {
  console.error(`✖ ${findings.length} raw value(s) where a token belongs:\n${findings.join("\n")}`);
  process.exit(1);
}
console.log("✔ Component source uses tokens only");
