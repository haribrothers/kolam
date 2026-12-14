// Records the built-in motion presets from @kolamui/motion (their group, engine, depth and
// reduced-motion form) in a module the site imports. The package's entry is client code, so the
// pages built on the server read this copy instead. Runs before Next.js; never committed.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { motionPresets } from "@kolamui/motion";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));

export const motionDataFile = path.join(siteRoot, ".generated/motion.json");

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  await mkdir(path.dirname(motionDataFile), { recursive: true });
  await writeFile(motionDataFile, `${JSON.stringify({ presets: motionPresets })}\n`);
  console.log(`✔ ${Object.keys(motionPresets).length} motion presets recorded`);
}
