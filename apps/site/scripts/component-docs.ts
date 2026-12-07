// Records what every component page and index card shows into a module the site imports: the
// props, examples and accessibility notes from each component's folder, for the components the
// registry this build serves lists. A new component gets its page and card with no page file; a
// component missing its summary, an example or its accessibility notes fails here, named. Runs
// after the registry build, before Next.js; the result is a build output, never committed.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentDocs } from "@internal/registry-build/component-docs";
import { componentPrompt, installNote } from "@internal/registry-build/component-markdown";
import { componentPagesFor } from "../src/lib/components/page-data.ts";
import { type RegistryItem, registryFolder } from "../src/lib/registry-items.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const uiSrc = path.resolve(siteRoot, "../../packages/ui/src");

export const componentDocsFile = path.join(siteRoot, ".generated/component-docs.json");

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  try {
    const folder = path.join(
      siteRoot,
      "public",
      registryFolder(siteEnvironmentFromEnv(process.env)),
    );
    const index = JSON.parse(await readFile(path.join(folder, "index.json"), "utf8")) as {
      items: RegistryItem[];
    };
    const docs = (await readComponentDocs(uiSrc)).map((doc) => ({
      ...doc,
      installNote: installNote(doc),
      prompt: componentPrompt(doc),
    }));
    const pages = componentPagesFor(docs, index.items, new Date());
    await mkdir(path.dirname(componentDocsFile), { recursive: true });
    await writeFile(componentDocsFile, `${JSON.stringify(pages)}\n`);
    console.log(`✔ ${pages.length} component pages`);
  } catch (error) {
    console.error(`✖ ${(error as Error).message}`);
    process.exit(1);
  }
}
