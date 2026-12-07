// Lists the inline scripts of every prerendered page, as sha256 hashes, for the Worker's Content
// Security Policy. Runs after the Cloudflare build, which the Worker is bundled from.
import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { themeScript } from "../src/components/site/theme-script.ts";
import { htmlRoute, inlineScripts, type PagePolicies } from "../src/lib/content-security-policy.ts";
import { sandpackBundlerOrigin } from "../src/lib/playground/security.ts";

const site = fileURLToPath(new URL("..", import.meta.url));
const appFolder = path.join(site, ".next/server/app");
const output = path.join(site, ".open-next/content-security-policy.json");

const sha256 = (text: string) => `sha256-${createHash("sha256").update(text).digest("base64")}`;

/** The installed Sandpack client's version, which names its bundler's origin. */
async function sandpackClientVersion(): Promise<string> {
  // The package doesn't export its package.json, so it is read next to the resolved entry.
  const entry = createRequire(import.meta.url).resolve("@codesandbox/sandpack-client");
  const manifest = new URL("../package.json", pathToFileURL(entry));
  return (JSON.parse(await readFile(manifest, "utf8")) as { version: string }).version;
}

const files = (await readdir(appFolder, { recursive: true })).filter((file) =>
  file.endsWith(".html"),
);
if (files.length === 0)
  throw new Error(`No prerendered pages in ${appFolder}. Build the site first.`);

const pages: Record<string, string[]> = {};
for (const file of files.sort()) {
  const html = await readFile(path.join(appFolder, file), "utf8");
  pages[htmlRoute(file)] = [...new Set(inlineScripts(html).map(sha256))];
}

const policies: PagePolicies = {
  always: [sha256(themeScript)],
  pages,
  bundlerOrigin: sandpackBundlerOrigin(await sandpackClientVersion()),
};
await writeFile(output, `${JSON.stringify(policies)}\n`);
console.log(`content security policy: ${files.length} pages`);
