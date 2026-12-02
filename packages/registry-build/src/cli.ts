import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry, isKolamError, writeRegistry } from "@kolamui/registry";
import { writeSourceProject } from "./kolam-items.ts";

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const uiSrc = path.join(repoRoot, "packages/ui/src");
const sourceDir = fileURLToPath(new URL("../.source/", import.meta.url));
const publicDir = path.join(repoRoot, "apps/site/public");

/** `--staging` also builds the internal items into public/r-staging. */
const staging = process.argv.includes("--staging");

try {
  const manifest = await writeSourceProject(uiSrc, sourceDir);
  const builds = [{ out: path.join(publicDir, "r"), staging: false }];
  if (staging) builds.push({ out: path.join(publicDir, "r-staging"), staging: true });
  for (const build of builds) {
    const result = await buildRegistry(manifest, { root: sourceDir, staging: build.staging });
    await writeRegistry(build.out, result);
    const relative = path.relative(repoRoot, build.out);
    console.log(`✔ ${relative}: ${result.items.length} of ${manifest.items.length} items`);
  }
} catch (error) {
  if (isKolamError(error)) {
    console.error(`✖ ${error.message}`);
    for (const field of error.fields ?? []) console.error(`  ${field.path}: ${field.message}`);
    process.exit(error.exitCode);
  }
  throw error;
}
