import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { generateProjectCss, type ProjectSettings, tokens } from "@kolamui/tokens";
import type { Page } from "@playwright/test";
import { compile } from "@tailwindcss/node";

const require = createRequire(import.meta.url);
const siteDir = fileURLToPath(new URL("../..", import.meta.url));
const tokenFile = (name: string) => readFile(require.resolve(`@kolamui/tokens/${name}`), "utf8");

/**
 * The CSS a Kolam project gets from `kolam init` (tokens, Tailwind mapping, project settings),
 * compiled by Tailwind for the classes used in `html`.
 */
export async function kolamCss(html: string, settings: ProjectSettings = {}): Promise<string> {
  const source = [
    '@import "tailwindcss";',
    await tokenFile("kolam.css"),
    await tokenFile("theme.css"),
    generateProjectCss(tokens, settings),
  ].join("\n");
  const compiler = await compile(source, { base: siteDir, onDependency() {} });
  const candidates = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) =>
    (m[1] ?? "").split(/\s+/),
  );
  return compiler.build(candidates);
}

/** Serves a full HTML document at a real origin, so storage and CSP headers work. */
export async function serveDocument(
  page: Page,
  document: string,
  headers: Record<string, string> = {},
): Promise<void> {
  await page.route("http://kolam.test/**", (route) =>
    route.fulfill({ contentType: "text/html", body: document, headers }),
  );
  await page.goto("http://kolam.test/");
}

/** Compiles a project's own CSS file with Tailwind for the classes in `html`. */
export async function compileProjectCss(css: string, base: string, html: string): Promise<string> {
  const compiler = await compile(css, { base, onDependency() {} });
  const candidates = [...html.matchAll(/class="([^"]*)"/g)].flatMap((m) =>
    (m[1] ?? "").split(/\s+/),
  );
  return compiler.build(candidates);
}

/** Serves `body` as a page at a real origin (so storage works) with Kolam's CSS for it. */
export async function showPage(
  page: Page,
  body: string,
  options: {
    settings?: ProjectSettings;
    head?: string;
    htmlAttributes?: string;
    headers?: Record<string, string>;
  } = {},
): Promise<void> {
  const css = await kolamCss(body, options.settings);
  const document = `<!doctype html><html lang="en" ${options.htmlAttributes ?? ""}><head><meta charset="utf-8"><title>Test</title>${options.head ?? ""}<style>${css}</style></head><body>${body}</body></html>`;
  await page.route("http://kolam.test/**", (route) =>
    route.fulfill({ contentType: "text/html", body: document, headers: options.headers ?? {} }),
  );
  await page.goto("http://kolam.test/");
}

/** The computed value of a custom property on an element. */
export function tokenValue(page: Page, selector: string, name: string): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop).trim(), name);
}

/** A computed style property of an element. */
export function style(page: Page, selector: string, property: string): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
}
