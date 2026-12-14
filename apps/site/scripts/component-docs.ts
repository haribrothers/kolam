// Records what every component page and index card shows into a module the site imports: the
// props, examples and accessibility notes from each component's folder, for the components the
// registry this build serves lists. A new component gets its page and card with no page file; a
// component missing its summary, an example or its accessibility notes fails here, named. Runs
// after the registry build, before Next.js; the result is a build output, never committed. The
// component effects' pages are recorded the same way, from each effect's folder.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readComponentDocs } from "@internal/registry-build/component-docs";
import { componentPrompt, installNote } from "@internal/registry-build/component-markdown";
import {
  effectInstallNote,
  effectPrintedLine,
  effectUsage,
  readEffectDocs,
  writeYourOwn,
  writeYourOwnLead,
  writeYourOwnNote,
} from "@internal/registry-build/effect-items";
import { type ComponentEffectPage, componentEffectPagesFor } from "../src/lib/component-effects.ts";
import { componentPagesFor } from "../src/lib/components/page-data.ts";
import { type RegistryItem, registryFolder } from "../src/lib/registry-items.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));
const uiSrc = path.resolve(siteRoot, "../../packages/ui/src");

export const componentDocsFile = path.join(siteRoot, ".generated/component-docs.json");
/** The component effects' pages (packages/ui/effects), for the effects the registry lists. */
export const componentEffectsFile = path.join(siteRoot, ".generated/component-effects.json");

const tick = (text: string) => `\`${text}\``;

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
    const effects: ComponentEffectPage[] = componentEffectPagesFor(
      (await readEffectDocs(path.join(uiSrc, "../effects"))).map((doc) => ({
        ...doc,
        usage: effectUsage(doc.name),
        installNote: effectInstallNote(doc, tick),
        printedLine: effectPrintedLine(doc.name, tick),
        own: { lead: writeYourOwnLead, code: writeYourOwn, note: writeYourOwnNote },
      })),
      index.items,
    );
    await writeFile(componentEffectsFile, `${JSON.stringify(effects)}\n`);
    console.log(
      `✔ ${pages.length} component pages and ${effects.length} component effect ${effects.length === 1 ? "page" : "pages"}`,
    );
  } catch (error) {
    console.error(`✖ ${(error as Error).message}`);
    process.exit(1);
  }
}
