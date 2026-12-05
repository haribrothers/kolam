// Runs before every site build. Fails the build on a docs page with a bad `release` or `phase`,
// a link to a docs page that a production build leaves out, a heading inside <WhenShipped>, and,
// on production builds, a legal page that still holds a placeholder. Staging builds only warn
// about links to missing pages and placeholders.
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
  type DocsPageFile,
} from "../src/lib/content-check.ts";
import { type SiteEnvironment, siteEnvironmentFromEnv } from "../src/lib/release.ts";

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

/** Docs URLs that app routes serve, such as `src/app/(site)/docs/components/page.tsx`. */
async function docsRouteUrls(appDir: string): Promise<string[]> {
  const urls: string[] = [];
  for (const file of await walk(appDir)) {
    if (!/[/\\]page\.tsx$/.test(file)) continue;
    const segments = path
      .relative(appDir, path.dirname(file))
      .split(path.sep)
      .filter((segment) => segment && !/^\(.*\)$/.test(segment));
    if (segments[0] !== "docs" || segments.some((segment) => segment.startsWith("["))) continue;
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
  const docsDir = path.join(root, "content/docs");
  const legalDir = path.join(root, "content/legal");
  const pages: DocsPageFile[] = [];
  const metaFiles: ContentFile[] = [];
  for (const file of await walk(docsDir)) {
    const source = await readFile(file, "utf8");
    if (/\.mdx?$/.test(file)) {
      pages.push({ file: shown(file), source, relativePath: path.relative(docsDir, file) });
    } else if (path.basename(file) === "meta.json") {
      metaFiles.push({ file: shown(file), source });
    }
  }
  const legal: ContentFile[] = [];
  for (const file of await walk(legalDir)) {
    if (/\.mdx?$/.test(file))
      legal.push({ file: shown(file), source: await readFile(file, "utf8") });
  }
  const legalUrls = legal.map(
    (page) => `/legal/${path.basename(page.file).replace(/\.mdx?$/, "")}`,
  );
  const docs = checkDocs(pages, metaFiles, {
    environment,
    phaseContext: phaseContextFromEnv(env),
    legalUrls,
    routeUrls: await docsRouteUrls(path.join(root, "src/app")),
  });
  const placeholders = checkLegal(legal, environment);
  const headings = checkHeldBackHeadings([...pages, ...legal]);
  return {
    errors: [...docs.errors, ...placeholders.errors, ...headings.errors],
    warnings: [...docs.warnings, ...placeholders.warnings],
  };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const environment = siteEnvironmentFromEnv(process.env);
  const { errors, warnings } = await checkContent(siteRoot, environment, process.env);
  for (const warning of warnings) console.warn(`! ${warning}`);
  if (errors.length > 0) {
    console.error(
      `✖ The ${environment} site can't be built:\n${errors.map((e) => `  ${e}`).join("\n")}`,
    );
    process.exit(1);
  }
  console.log(`✔ Site content is ready for a ${environment} build`);
}
