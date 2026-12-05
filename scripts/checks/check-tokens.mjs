#!/usr/bin/env node
// Fails when component source has a raw colour, px radius or ms duration where a token belongs,
// naming each file and line. Covers every source file of packages/ui except its tests.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRawValues } from "@kolamui/registry";

const root = fileURLToPath(new URL("../../", import.meta.url));
const scanned = ["packages/ui/src", "packages/ui/lib", "packages/ui/system", "packages/ui/states"];

async function* sourceFiles(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* sourceFiles(full);
    else if (/\.(tsx?|css)$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name)) yield full;
  }
}

const findings = [];
for (const dir of scanned) {
  for await (const file of sourceFiles(path.join(root, dir))) {
    for (const f of findRawValues(await readFile(file, "utf8"))) {
      findings.push(`${path.relative(root, file)}:${f.line}:${f.column}  raw ${f.kind} ${f.text}`);
    }
  }
}

if (findings.length > 0) {
  console.error(`✖ ${findings.length} raw value(s) where a token belongs:\n${findings.join("\n")}`);
  process.exit(1);
}
console.log("✔ Component source uses tokens only");
