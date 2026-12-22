// Runs before every site build. Fails the build on a docs page with a bad `release` or `phase`,
// a link to a page that the build leaves out (from the docs, the changelog or the roadmap), a
// heading inside <WhenShipped>, a roadmap that isn't valid or names a plan before pricing is
// public, a motion-library item without a card or a scene in its gallery, and, on production
// builds, a legal page that still holds a placeholder. Staging builds
// only warn about links to missing pages and placeholders.
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { phaseContextFromEnv } from "@internal/config/flags";
import {
  type CheckResult,
  type ContentFile,
  checkDocs,
  checkHeldBackHeadings,
  checkLegal,
  checkPathLinks,
  checkRoadmap,
  type DocsPageFile,
  docsPublicPages,
} from "../src/lib/content-check.ts";
import { type SiteEnvironment, siteEnvironmentFromEnv } from "../src/lib/release.ts";
import { heldBackSections } from "../src/lib/site-nav.ts";

const siteRoot = fileURLToPath(new URL("../", import.meta.url));

async function walk(dir: string): Promise<string[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
  return files.sort();
}

/** Folders of the app that aren't public pages: internal sheets, previews and API routes. */
const privateRoots = new Set(["system", "preview", "api"]);

/**
 * The addresses app routes serve, such as `/docs/components` for
 * `src/app/(site)/docs/components/page.tsx` and `/changelog/rss.xml` for its route file.
 * Routes with a parameter are left out: their pages come from content.
 */
async function appRouteUrls(appDir: string): Promise<string[]> {
  const urls: string[] = [];
  for (const file of await walk(appDir)) {
    if (!/[/\\](?:page\.tsx|route\.ts)$/.test(file)) continue;
    const segments = path
      .relative(appDir, path.dirname(file))
      .split(path.sep)
      .filter((segment) => segment && !/^\(.*\)$/.test(segment));
    if (segments.some((segment) => segment.startsWith("["))) continue;
    if (segments[0] !== undefined && privateRoots.has(segments[0])) continue;
    urls.push(`/${segments.join("/")}`);
  }
  return urls;
}

export async function checkContent(
  root: string,
  environment: SiteEnvironment,
  env: Readonly<Record<string, string | undefined>> = {},
): Promise<CheckResult> {
  const shown = (file: string) => path.relative(root, file).split(path.sep).join("/");
  const read = async (file: string): Promise<ContentFile> => ({
    file: shown(file),
    source: await readFile(file, "utf8"),
  });
  const phaseContext = phaseContextFromEnv(env);
  const docsDir = path.join(root, "content/docs");
  const legalDir = path.join(root, "content/legal");
  const pages: DocsPageFile[] = [];
  const metaFiles: ContentFile[] = [];
  for (const file of await walk(docsDir)) {
    if (/\.mdx?$/.test(file)) {
      pages.push({ ...(await read(file)), relativePath: path.relative(docsDir, file) });
    } else if (path.basename(file) === "meta.json") {
      metaFiles.push(await read(file));
    }
  }
  const legal: ContentFile[] = [];
  for (const file of await walk(legalDir)) {
    if (/\.mdx?$/.test(file)) legal.push(await read(file));
  }
  const legalUrls = legal.map(
    (page) => `/legal/${path.basename(page.file).replace(/\.mdx?$/, "")}`,
  );
  const routeUrls = await appRouteUrls(path.join(root, "src/app"));
  const docsRouteUrls = routeUrls.filter((url) => url === "/docs" || url.startsWith("/docs/"));
  const docs = checkDocs(pages, metaFiles, {
    environment,
    phaseContext,
    legalUrls,
    routeUrls: docsRouteUrls,
  });

  // The changelog and the roadmap may link anywhere on the site, so they are checked against
  // every page this build publishes.
  const docsPages = docsPublicPages(pages, { environment, phaseContext, routeUrls: docsRouteUrls });
  const heldBack = new Map([...docsPages.heldBack, ...heldBackSections(phaseContext, environment)]);
  const published = new Set(
    [...docsPages.published, ...legalUrls, ...routeUrls].filter((url) => !heldBack.has(url)),
  );
  const linked: ContentFile[] = [];
  for (const file of await walk(path.join(root, "content/changelog"))) {
    if (/\.mdx?$/.test(file)) linked.push(await read(file));
  }
  const roadmap: CheckResult = { errors: [], warnings: [] };
  try {
    const file = await read(path.join(root, "content/roadmap.json"));
    linked.push(file);
    const checked = checkRoadmap(file, phaseContext);
    roadmap.errors.push(...checked.errors);
  } catch {
    // A site without a roadmap file has nothing to check.
  }
  const links = checkPathLinks(linked, { published, heldBack }, environment);

  const placeholders = checkLegal(legal, environment);
  const headings = checkHeldBackHeadings([...pages, ...legal]);
  return {
    errors: [
      ...docs.errors,
      ...roadmap.errors,
      ...links.errors,
      ...placeholders.errors,
      ...headings.errors,
    ],
    warnings: [...docs.warnings, ...links.warnings, ...placeholders.warnings],
  };
}

/**
 * The motion-library items under `uiRoot` (packages/ui) that their gallery can't show: each needs
 * a card, and a scene, which holds the item's poster frame until it plays. Read as text, since
 * the scenes are client components.
 */
export async function checkGallery(root: string, uiRoot: string): Promise<string[]> {
  const read = (file: string) => readFile(path.join(root, "src", file), "utf8");
  const scenes = new Set(
    [
      ...((await read("components/effects/scenes/scenes.tsx"))
        .split("export const galleryScenes")[1]
        ?.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm) ?? []),
      ...((await read("components/effects/scenes/component-effect-scenes.tsx"))
        .split("export const componentEffectScenes")[1]
        ?.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm) ?? []),
      ...((await read("components/effects/scenes/feedback-scenes.tsx"))
        .split("export const feedbackScenes")[1]
        ?.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm) ?? []),
      ...((await read("components/effects/scenes/interaction-scenes.tsx"))
        .split("export const interactionScenes")[1]
        ?.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm) ?? []),
      ...((await read("components/effects/scenes/text-scenes.tsx"))
        .split("export const textScenes")[1]
        ?.matchAll(/^ {2}"?([a-z0-9-]+)"?: \{/gm) ?? []),
    ].map((match) => match[1]),
  );
  const cards = new Set(
    [...(await read("lib/effects-gallery.ts")).matchAll(/^ {4}name: "([a-z0-9-]+)"/gm)].map(
      (match) => match[1],
    ),
  );
  const errors: string[] = [];
  const folders = ["src", "effects"].map((folder) => walk(path.join(uiRoot, folder)));
  for (const file of (await Promise.all(folders)).flat()) {
    if (path.basename(file) !== "item.json") continue;
    const item = JSON.parse(await readFile(file, "utf8")) as {
      name: string;
      kind: string;
      meta?: { family?: string };
    };
    if (item.kind !== "effect" && !item.meta?.family) continue;
    // A component effect's card is made from its item.json.
    if (item.kind !== "effect" && !cards.has(item.name))
      errors.push(`${item.name} has no card in src/lib/effects-gallery.ts.`);
    if (!scenes.has(item.name))
      errors.push(`${item.name} has no gallery scene, which also draws its poster frame.`);
  }
  return errors;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const environment = siteEnvironmentFromEnv(process.env);
  const { errors, warnings } = await checkContent(siteRoot, environment, process.env);
  errors.push(...(await checkGallery(siteRoot, path.resolve(siteRoot, "../../packages/ui"))));
  for (const warning of warnings) console.warn(`! ${warning}`);
  if (errors.length > 0) {
    console.error(
      `✖ The ${environment} site can't be built:\n${errors.map((e) => `  ${e}`).join("\n")}`,
    );
    process.exit(1);
  }
  console.log(`✔ Site content is ready for a ${environment} build`);
}
