import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BrowserContext, Page, Route } from "@playwright/test";

/**
 * Runs the playground preview without the internet. The in-browser bundler is the copy the
 * Sandpack client package ships (the same build CodeSandbox hosts), served at the address the
 * client asks for, and every npm file the bundler fetches from jsDelivr comes from this
 * repository's installed packages. The bundler's load-time report is dropped.
 */

const siteRoot = fileURLToPath(new URL("../../", import.meta.url));
const repoRoot = path.resolve(siteRoot, "../..");
const store = path.join(repoRoot, "node_modules/.pnpm");
const sandpackPackage = path.join(siteRoot, "node_modules/@codesandbox/sandpack-client");
const bundlerFiles = path.join(sandpackPackage, "sandpack");

const sandpackVersion = (
  JSON.parse(readFileSync(path.join(sandpackPackage, "package.json"), "utf8")) as {
    version: string;
  }
).version;

/** The address the Sandpack client loads its bundler from. */
export const bundlerOrigin = `https://${sandpackVersion.replaceAll(".", "-")}-sandpack.codesandbox.io`;

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".cjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".wasm": "application/wasm",
};
const typeOf = (file: string) => types[path.extname(file)] ?? "application/octet-stream";

/**
 * This repository's own packages, such as @kolamui/icons, as built here: the playground's items
 * may need one before its release, and the preview runs the code this checkout has.
 */
function workspacePackage(name: string): Map<string, string> {
  const found = new Map<string, string>();
  const packages = path.join(repoRoot, "packages");
  for (const entry of readdirSync(packages)) {
    const manifest = path.join(packages, entry, "package.json");
    if (!existsSync(manifest)) continue;
    const { name: own, version } = JSON.parse(readFileSync(manifest, "utf8")) as {
      name: string;
      version: string;
    };
    if (own === name) found.set(version, path.join(packages, entry));
  }
  return found;
}

/** Installed copies of each package in the pnpm store: version → folder. */
function installed(name: string): Map<string, string> {
  if (name.startsWith("@kolamui/")) {
    const own = workspacePackage(name);
    if (own.size > 0) return own;
  }
  const prefix = `${name.replace("/", "+")}@`;
  const found = new Map<string, string>();
  for (const entry of readdirSync(store)) {
    if (!entry.startsWith(prefix)) continue;
    const version = entry.slice(prefix.length).split("_")[0] as string;
    const folder = path.join(store, entry, "node_modules", name);
    if (!found.has(version) && existsSync(path.join(folder, "package.json"))) {
      found.set(version, folder);
    }
  }
  return found;
}

const packageCache = new Map<string, Map<string, string>>();
function versionsOf(name: string): Map<string, string> {
  let versions = packageCache.get(name);
  if (!versions) {
    versions = installed(name);
    packageCache.set(name, versions);
  }
  return versions;
}

const semver = createRequire(path.join(store, "semver@7.8.6/node_modules/semver/package.json"))(
  "semver",
) as {
  maxSatisfying(versions: string[], range: string): string | null;
  valid(version: string): string | null;
};

/** The folder of the highest installed copy matching `version` (an exact version or a range). */
function folderOf(name: string, version: string): string | undefined {
  const versions = versionsOf(name);
  const exact = versions.get(version);
  if (exact) return exact;
  // A package the site's catalog doesn't pin, such as a workspace package, is asked for as latest.
  if (version === "latest") return [...versions.values()].at(-1);
  const best = semver.maxSatisfying([...versions.keys()], version);
  return best ? versions.get(best) : undefined;
}

/**
 * Packages the bundler adds to every sandbox for its own tooling (Babel, Node shims, the Babel
 * runtime of old projects). The preview code never imports them, and they are not installed
 * here, so each is answered with an empty package. React Refresh is a dev dependency of the site.
 */
const toolingPackages = new Set(["node-libs-browser", "@babel/core", "babel-runtime"]);
const emptyPackage = (name: string) => ({
  "/package.json": JSON.stringify({ name, version: "0.0.0", main: "index.js" }),
  "/index.js": "module.exports = {};\n",
});

function listFiles(folder: string, base = ""): { name: string; size: number }[] {
  const files: { name: string; size: number }[] = [];
  for (const entry of readdirSync(path.join(folder, base), { withFileTypes: true })) {
    const relative = `${base}/${entry.name}`;
    if (entry.isDirectory()) {
      if (entry.name === "node_modules") continue;
      files.push(...listFiles(folder, relative));
    } else {
      files.push({ name: relative, size: statSync(path.join(folder, relative)).size });
    }
  }
  return files;
}

/** Splits `@scope/name@1.2.3/path` or `name@1.2.3/path` into its parts. */
function parseSpecifier(specifier: string): { name: string; version?: string; file: string } {
  const scoped = specifier.startsWith("@");
  const parts = specifier.split("/");
  const head = scoped ? `${parts[0]}/${parts[1]}` : (parts[0] as string);
  const rest = parts.slice(scoped ? 2 : 1).join("/");
  const at = head.lastIndexOf("@");
  if (at > 0) {
    return { name: head.slice(0, at), version: head.slice(at + 1), file: rest ? `/${rest}` : "" };
  }
  return { name: head, file: rest ? `/${rest}` : "" };
}

const notFound = (route: Route) =>
  route.fulfill({ status: 404, contentType: "text/plain", body: "Not found" });

async function serveBundler(route: Route) {
  const url = new URL(route.request().url());
  let file = path.join(bundlerFiles, decodeURIComponent(url.pathname));
  if (!file.startsWith(bundlerFiles)) return notFound(route);
  if (url.pathname === "/" || !existsSync(file) || statSync(file).isDirectory()) {
    file = path.join(bundlerFiles, "index.html");
  }
  return route.fulfill({
    status: 200,
    contentType: typeOf(file),
    headers: { "access-control-allow-origin": "*" },
    body: readFileSync(file),
  });
}

async function serveRegistryData(route: Route) {
  const url = new URL(route.request().url());
  const specifier = decodeURIComponent(url.pathname.replace(/^\/v1\/package\/npm\//, ""));
  const flat = specifier.endsWith("/flat");
  const { name, version } = parseSpecifier(flat ? specifier.slice(0, -"/flat".length) : specifier);
  const versions = versionsOf(name);
  const tooling = versions.size === 0 && toolingPackages.has(name);
  if (versions.size === 0 && !tooling) return notFound(route);
  const json = (body: unknown) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body),
    });
  if (!flat) {
    const list = tooling ? ["0.0.0"] : [...versions.keys()];
    return json({ tags: { latest: list.at(-1) }, versions: list });
  }
  if (tooling) {
    const files = Object.entries(emptyPackage(name));
    return json({ files: files.map(([file, body]) => ({ name: file, size: body.length })) });
  }
  const folder = version ? folderOf(name, version) : undefined;
  if (!folder) return notFound(route);
  return json({ default: "/index.js", files: listFiles(folder) });
}

async function serveNpmFile(route: Route) {
  const url = new URL(route.request().url());
  const specifier = decodeURIComponent(url.pathname.replace(/^\/npm\//, "").replace(/^\//, ""));
  const { name, version, file } = parseSpecifier(specifier);
  if (versionsOf(name).size === 0 && toolingPackages.has(name)) {
    const body = emptyPackage(name)[(file || "/package.json") as "/package.json"];
    if (body === undefined) return notFound(route);
    return route.fulfill({
      status: 200,
      contentType: typeOf(file || "/package.json"),
      headers: { "access-control-allow-origin": "*" },
      body,
    });
  }
  const folder = version ? folderOf(name, version) : [...versionsOf(name).values()].at(-1);
  if (!folder) return notFound(route);
  const target = path.join(folder, file || "/package.json");
  if (!target.startsWith(folder) || !existsSync(target) || statSync(target).isDirectory()) {
    return notFound(route);
  }
  return route.fulfill({
    status: 200,
    contentType: typeOf(target),
    headers: { "access-control-allow-origin": "*" },
    body: readFileSync(target),
  });
}

/** Routes the bundler and its npm downloads to local files for one page or a whole context. */
export async function useLocalSandpack(target: Page | BrowserContext): Promise<void> {
  await target.route(`${bundlerOrigin}/**`, serveBundler);
  await target.route("https://data.jsdelivr.com/**", serveRegistryData);
  await target.route("https://cdn.jsdelivr.net/**", serveNpmFile);
  await target.route("https://unpkg.com/**", serveNpmFile);
  // Prebuilt dependency bundles are never asked for (the playground fetches dependencies file by
  // file), and the bundler's timing report goes nowhere.
  await target.route("https://prod-packager-packages.codesandbox.io/**", (route) => route.abort());
  await target.route("https://aiwi8rnkp5.execute-api.eu-west-1.amazonaws.com/**", (route) =>
    route.abort(),
  );
  await target.route("https://col.csbops.io/**", (route) => route.abort());
}
