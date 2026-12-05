import type { PhaseContext } from "@internal/config/flags";
import {
  defaultRelease,
  isPageBuilt,
  isRelease,
  type PageGate,
  parsePhase,
  type SiteEnvironment,
} from "./release.ts";

/**
 * Checks the site's content files before a build: release frontmatter, links between docs pages
 * and placeholders left in legal pages. Pure functions over file text, so the build script and
 * the tests share them.
 */

export interface CheckResult {
  errors: string[];
  warnings: string[];
}

/** The URL of a docs page from its path inside the docs folder: `cli/index.mdx` is `/docs/cli`. */
export function docsUrlFromFile(relativePath: string): string {
  const parts = relativePath
    .replace(/\\/g, "/")
    .replace(/\.mdx?$/, "")
    .split("/");
  if (parts.at(-1) === "index") parts.pop();
  return ["/docs", ...parts].join("/").replace(/\/$/, "");
}

/** Reads the flat `key: value` frontmatter at the top of a Markdown file. */
export function parseFrontmatter(source: string): Record<string, string> {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(source);
  const result: Record<string, string> = {};
  if (!match?.[1]) return result;
  for (const line of match[1].split(/\r?\n/)) {
    const pair = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (!pair?.[1]) continue;
    result[pair[1]] = (pair[2] ?? "").trim().replace(/^(["'])(.*)\1$/, "$2");
  }
  return result;
}

/** The release stage and phase a page's frontmatter asks for. Throws on values it can't use. */
export function pageGateFromFrontmatter(frontmatter: Record<string, string>): PageGate {
  const release = frontmatter.release ?? defaultRelease;
  if (!isRelease(release)) {
    throw new Error(`"release" must be internal, preview or stable; got "${release}".`);
  }
  return { release, phase: parsePhase(frontmatter.phase) };
}

const lineOf = (source: string, index: number) => source.slice(0, index).split("\n").length;

/**
 * Text still waiting for a real value: a bracketed name in capitals such as `[PLACEHOLDER]`,
 * `[DATE]` or `[SUPPORT EMAIL]`, or a note such as `[PLACEHOLDER: the contact email]`. A Markdown
 * link whose text happens to be in capitals is not one.
 */
export function findPlaceholders(source: string): { line: number; text: string }[] {
  const found: { line: number; text: string }[] = [];
  for (const match of source.matchAll(/\[(?:PLACEHOLDER\b[^\]]*|[A-Z][A-Z0-9 _-]*)\](?!\()/g)) {
    found.push({ line: lineOf(source, match.index), text: match[0] });
  }
  return found;
}

/** Links to other pages of this site under /docs or /legal, without their hash or query. */
export function findSiteLinks(source: string): { line: number; href: string }[] {
  const patterns = [
    /\]\((\/(?:docs|legal)(?:[/?#][^)\s]*)?)\)/g,
    /href[=:]\s*\{?\s*["'](\/(?:docs|legal)(?:[/?#][^"']*)?)["']/g,
  ];
  const found: { line: number; href: string }[] = [];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) {
      const href = (match[1] ?? "").replace(/[?#].*$/, "").replace(/(.)\/$/, "$1");
      found.push({ line: lineOf(source, match.index), href });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

export interface ContentFile {
  /** The path shown in messages, such as `content/docs/index.mdx`. */
  file: string;
  source: string;
}

export interface DocsPageFile extends ContentFile {
  /** The page's path inside the docs folder. */
  relativePath: string;
}

export interface CheckOptions {
  environment: SiteEnvironment;
  phaseContext?: PhaseContext;
  /** URLs of the legal pages, such as `/legal/terms`. */
  legalUrls?: readonly string[];
  /** Docs URLs served by app routes rather than content files, such as `/docs/components`. */
  routeUrls?: readonly string[];
}

/**
 * Every docs link must reach a page. Production builds also fail on a link from a built page to
 * a page production leaves out, naming the page and the link; staging only warns about links to
 * pages that don't exist yet.
 */
export function checkDocs(
  pages: readonly DocsPageFile[],
  metaFiles: readonly ContentFile[],
  options: CheckOptions,
): CheckResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const gates = new Map<string, PageGate>();
  const built = new Set<string>(options.routeUrls ?? []);
  for (const url of built) gates.set(url, { release: "stable" });

  for (const page of pages) {
    const url = docsUrlFromFile(page.relativePath);
    try {
      const gate = pageGateFromFrontmatter(parseFrontmatter(page.source));
      gates.set(url, gate);
      if (isPageBuilt(gate, options.environment, options.phaseContext)) built.add(url);
    } catch (error) {
      errors.push(`${page.file}: ${(error as Error).message}`);
    }
  }

  const legal = new Set(options.legalUrls ?? []);
  const production = options.environment === "production";
  const sources = [
    ...pages
      .filter((page) => built.has(docsUrlFromFile(page.relativePath)))
      .map((page) => ({ file: page.file, source: page.source })),
    ...metaFiles,
  ];
  for (const { file, source } of sources) {
    for (const link of findSiteLinks(source)) {
      const where = `${file}:${link.line}`;
      if (link.href.startsWith("/legal")) {
        if (!legal.has(link.href))
          errors.push(`${where} links to ${link.href}, which doesn't exist`);
        continue;
      }
      const gate = gates.get(link.href);
      if (!gate) {
        const message = `${where} links to ${link.href}, which doesn't exist`;
        (production ? errors : warnings).push(message);
      } else if (!built.has(link.href)) {
        errors.push(
          `${where} links to ${link.href}, which isn't public (release: ${gate.release}${
            gate.phase === undefined ? "" : `, phase ${gate.phase}`
          })`,
        );
      }
    }
  }
  return { errors, warnings };
}

/** A production build fails while any legal page still holds a placeholder, naming the page. */
export function checkLegal(pages: readonly ContentFile[], environment: SiteEnvironment) {
  const result: CheckResult = { errors: [], warnings: [] };
  for (const page of pages) {
    for (const placeholder of findPlaceholders(page.source)) {
      const message = `${page.file}:${placeholder.line} still has the placeholder ${placeholder.text}`;
      (environment === "production" ? result.errors : result.warnings).push(message);
    }
  }
  return result;
}

/**
 * Content held back with <WhenShipped> must not hold a heading: the page outline is built from
 * every heading in the file, so it would list a section the page doesn't show.
 */
export function checkHeldBackHeadings(files: readonly ContentFile[]): CheckResult {
  const result: CheckResult = { errors: [], warnings: [] };
  for (const { file, source } of files) {
    for (const block of source.matchAll(/<WhenShipped\b[\s\S]*?<\/WhenShipped>/g)) {
      const heading = /^#{1,6}\s.*$/m.exec(block[0]);
      if (heading) {
        const line = lineOf(source, block.index + heading.index);
        result.errors.push(`${file}:${line} has a heading inside <WhenShipped>: ${heading[0]}`);
      }
    }
  }
  return result;
}
