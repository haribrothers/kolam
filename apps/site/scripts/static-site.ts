// Finishes the static build in out/ for the host, which only serves files: each page gets its Content
// Security Policy, the Markdown copies get their public addresses, and moved pages and headers go in
// _redirects and _headers.
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { blockRedirects } from "../src/lib/block-redirects.ts";
import { htmlRoute, inlineScripts, pagePolicy } from "../src/lib/content-security-policy.ts";
import { movedLibraryPages, movedPlaygrounds } from "../src/lib/motion-library.ts";
import { sandpackBundlerOrigin } from "../src/lib/playground/security.ts";
import { siteEnvironmentFromEnv } from "../src/lib/release.ts";

const site = fileURLToPath(new URL("..", import.meta.url));
const out = path.join(site, "out");
const production = siteEnvironmentFromEnv(process.env) === "production";
const sha256 = (text: string) => `sha256-${createHash("sha256").update(text).digest("base64")}`;

if (production) await rm(path.join(out, "r-staging"), { recursive: true, force: true });

// The Markdown copies: llms.mdx/docs/button is served as /docs/button.md.
const markdown = path.join(out, "llms.mdx");
for (const file of await readdir(markdown, { recursive: true })) {
  const from = path.join(markdown, file);
  if (!(await stat(from)).isFile() || file.endsWith(".txt")) continue;
  const to = file === "docs/index.md" ? "docs.md" : file.endsWith(".md") ? file : `${file}.md`;
  await rename(from, path.join(out, to));
}
await rm(markdown, { recursive: true });

// The policy goes in the page, since a header's line is too short for a long page's hashes. It comes
// before every script, and after the charset, which must be in a page's first 1024 bytes.
const entry = createRequire(import.meta.url).resolve("@codesandbox/sandpack-client");
const manifest = new URL("../package.json", pathToFileURL(entry));
const { version } = JSON.parse(await readFile(manifest, "utf8")) as { version: string };
const bundlerOrigin = sandpackBundlerOrigin(version);
const pages = (await readdir(out, { recursive: true })).filter(
  (file) => file.endsWith(".html") && !/^r(-staging)?\//.test(file),
);
let longest = 0;
for (const file of pages) {
  const html = await readFile(path.join(out, file), "utf8");
  const route = htmlRoute(file);
  const policy = pagePolicy(
    { always: [], pages: { [route]: inlineScripts(html).map(sha256) }, bundlerOrigin },
    route,
    200,
  )
    // Only a header can say who may frame a page: see _headers below.
    .replace(/; frame-ancestors [^;]*/, "");
  longest = Math.max(longest, policy.length);
  const tag = `<meta http-equiv="Content-Security-Policy" content="${policy}"/>`;
  const placed = html.replace(/<head>(<meta charSet="utf-8"\/>)?/i, (head) => head + tag);
  if (placed === html) throw new Error(`${file} has no <head> for its policy.`);
  await writeFile(path.join(out, file), placed);
}

const registry = path.join(site, "public", production ? "r" : "r-staging", "index.json");
const { items } = JSON.parse(await readFile(registry, "utf8")) as {
  items: { name: string; kind?: string; meta?: { group?: string; preview?: string } }[];
};
const moved = Object.entries(movedLibraryPages).flatMap(([from, to]) => [
  [from, to],
  [`${from}.md`, `${to}.md`],
]);
const redirects = [
  ...moved,
  ...Object.entries(movedPlaygrounds),
  ...blockRedirects(items).map(({ source, destination }) => [source, destination]),
];
// A template's pages with a parameter, such as an order, are all its first page's file.
const templates = items.filter((item) => item.kind === "template");
const rewrites = templates.flatMap((item) => {
  const routes = (item.meta as { routes?: string[] } | undefined)?.routes ?? [];
  const base = `/templates/${item.name}/preview`;
  return routes
    .filter((route) => route.includes(":"))
    .map((route) => `${base}${route} ${base} 200`);
});
await writeFile(
  path.join(out, "_redirects"),
  `${[...redirects.map(([from, to]) => `${from} ${to} 308`), ...rewrites].join("\n")}\n`,
);

const headers = [
  "/*",
  "  Content-Security-Policy: frame-ancestors 'self'",
  ...(production ? [] : ["  X-Robots-Tag: noindex"]),
  "/*.md",
  "  Content-Type: text/markdown; charset=utf-8",
  "/api/*",
  "  Content-Type: application/json",
  "/changelog/rss.xml",
  "  Content-Type: application/rss+xml; charset=utf-8",
];
const own = existsSync(path.join(site, "public/_headers"))
  ? await readFile(path.join(site, "public/_headers"), "utf8")
  : "";
await writeFile(path.join(out, "_headers"), `${own.trimEnd()}\n${headers.join("\n")}\n`);

const files = await readdir(out, { recursive: true, withFileTypes: true });
const count = files.filter((file) => file.isFile()).length;
if (count > 20_000) throw new Error(`${count} files: the host takes 20,000.`);
console.log(
  `static site: ${pages.length} pages, ${count} files, ${redirects.length} redirects, longest policy ${longest}`,
);
