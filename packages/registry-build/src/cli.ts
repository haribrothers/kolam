import { copyFile, mkdir } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildRegistry, isKolamError } from "@kolamui/registry";
import { readComponentDocs } from "./component-docs.ts";
import { componentMarkdown } from "./component-markdown.ts";
import { readEffectMeta } from "./effect-controls.ts";
import { writeSourceProject } from "./kolam-items.ts";
import { readPublished, writeEarlierVersions } from "./published.ts";
import { addSkillItem } from "./skill-item.ts";
import { writeThemeItems } from "./theme-items.ts";
import { writePublicFiles, writeRegistryFolder } from "./write-output.ts";

const repoRoot = fileURLToPath(new URL("../../../", import.meta.url));
const uiSrc = path.join(repoRoot, "packages/ui/src");
const sourceDir = fileURLToPath(new URL("../.source/", import.meta.url));
const publicDir = path.join(repoRoot, "apps/site/public");

/** `--staging` also builds the internal items into public/r-staging. */
const staging = process.argv.includes("--staging");

const require = createRequire(import.meta.url);
/** The JSON Schemas editors read through `$schema`, served at the site's root. */
const schemaFiles = [
  ["kolam.schema.json", "schema.json"],
  ["kolam-registry.schema.json", "registry-schema.json"],
] as const;

try {
  const schemaDir = path.join(
    path.dirname(require.resolve("@kolamui/schema/package.json")),
    "dist/json",
  );
  await mkdir(publicDir, { recursive: true });
  for (const [from, to] of schemaFiles) {
    await copyFile(path.join(schemaDir, from), path.join(publicDir, to));
  }
  // Every component page's Markdown, published as the item's docs; a component missing part of
  // its page fails the build here, naming the item.
  const docs = await readComponentDocs(uiSrc);
  const markdown = new Map(docs.map((doc) => [doc.name, componentMarkdown(doc)]));
  // Each effect's playground controls, from its props schema. An effect without them, or whose
  // controls don't match its props, fails the build here, naming the item.
  const effects = await readEffectMeta(uiSrc, docs);
  const manifest = await writeSourceProject(uiSrc, sourceDir, markdown, effects);
  await addSkillItem(
    manifest,
    path.join(repoRoot, "skills/kolam"),
    path.join(repoRoot, "packages/cli/package.json"),
    sourceDir,
  );
  const builds = [{ out: path.join(publicDir, "r"), staging: false }];
  if (staging) builds.push({ out: path.join(publicDir, "r-staging"), staging: true });
  const published = await readPublished();
  for (const build of builds) {
    const result = await buildRegistry(manifest, {
      root: sourceDir,
      staging: build.staging,
      strictStatus: true,
    });
    await writeRegistryFolder(build.out, result);
    // Installed items merge against the version they came from, so earlier ones stay available.
    await writeEarlierVersions(build.out, result.items, published);
    // The previews show the photos where an installed item would put them.
    await writePublicFiles(publicDir, result.items);
    const relative = path.relative(repoRoot, build.out);
    const skipped = result.skipped.length;
    const note =
      skipped > 0 ? ` (${skipped} internal ${skipped === 1 ? "item" : "items"} skipped)` : "";
    console.log(`✔ ${relative}: ${result.items.length} of ${manifest.items.length} items${note}`);
    for (const warning of result.warnings) console.log(`! ${warning}`);
    const themes = await writeThemeItems(path.join(build.out, "themes"), {
      staging: build.staging,
    });
    console.log(`✔ ${relative}/themes: ${themes.length} themes`);
  }
} catch (error) {
  if (isKolamError(error)) {
    if (error.fields?.length) {
      for (const field of error.fields) console.error(`✖ ${field.message}`);
    } else {
      console.error(`✖ ${error.message}`);
    }
    process.exit(error.exitCode);
  }
  throw error;
}
