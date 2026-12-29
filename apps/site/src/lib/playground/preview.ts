import { fontImports, itemPackages, type PlaygroundItem, type Sandbox } from "./sandbox.ts";

/**
 * What the in-browser bundler runs for a sandbox. The person's files keep their paths and line
 * numbers; next to them sit a hidden entry that mounts App, the page it renders into, and a
 * package.json for the bundler. Tailwind CSS 4 compiles globals.css in the preview itself, through
 * `@tailwindcss/browser`; the fonts globals.css imports load as stylesheets from the npm CDN the
 * bundler fetches packages from.
 */

export type BundlerFiles = Record<string, { code: string }>;

/** Where the bundler and the preview load npm files from. */
export const npmCdn = "https://cdn.jsdelivr.net/npm";

/** The hidden files the preview adds, under a folder no sandbox file can use. */
const previewFolder = "/kolam-preview";

export interface PreviewOptions {
  items: readonly PlaygroundItem[];
  versions: Readonly<Record<string, string>>;
  /** The site's colour mode, so the preview matches the page around it. */
  mode: "light" | "dark";
}

/** The one version of a package the site's catalog names, without the range sign. */
function exactVersion(name: string, versions: Readonly<Record<string, string>>) {
  return versions[name]?.replace(/^[~^]/, "");
}

/** A package at the version the site's catalog names. */
function pinned(name: string, versions: Readonly<Record<string, string>>): string {
  const version = exactVersion(name, versions);
  return version ? `${name}@${version}` : name;
}

/** The URL of a font stylesheet such as `@fontsource-variable/geist` or `@fontsource/hind/400.css`. */
export function fontStylesheetUrl(
  specifier: string,
  versions: Readonly<Record<string, string>>,
): string {
  const parts = specifier.split("/");
  const name = parts.slice(0, 2).join("/");
  const file = parts.slice(2).join("/") || "index.css";
  return `${npmCdn}/${pinned(name, versions)}/${file}`;
}

/** The scripts and stylesheets the preview page loads before the sandbox runs. */
export function previewResources(sandbox: Sandbox, versions: Readonly<Record<string, string>>) {
  const fonts = fontImports(sandbox.files["globals.css"] ?? "").map((specifier) =>
    fontStylesheetUrl(specifier, versions),
  );
  return [...fonts, `${npmCdn}/${pinned("@tailwindcss/browser", versions)}/dist/index.global.js`];
}

/**
 * globals.css as the in-browser Tailwind compiles it: font imports become comments (their
 * stylesheets load as resources instead), so every other line keeps its number.
 */
export function browserStylesheet(css: string): string {
  return css.replace(/^@import\s+["']@fontsource[^\n]*$/gm, (line) => `/* ${line} */`);
}

const entry = `import { createRoot } from "react-dom/client";
import App from "../App";
import { mode, styles } from "./settings";

// Tailwind compiles the sandbox's globals.css in the page; the style element is reused on every run.
let style = document.getElementById("kolam-styles");
if (!style) {
  style = document.createElement("style");
  style.id = "kolam-styles";
  style.setAttribute("type", "text/tailwindcss");
  document.head.appendChild(style);
}
style.textContent = styles;
document.documentElement.dataset.mode = mode;

// One React root while React stays the same, so a change renders again without reloading the page.
// New dependencies load React again; the old root is then unmounted and a new one made.
const page = window as unknown as {
  __kolamRoot?: { root: ReturnType<typeof createRoot>; createRoot: typeof createRoot };
};
if (page.__kolamRoot?.createRoot !== createRoot) {
  try {
    page.__kolamRoot?.root.unmount();
  } catch {
    // The old React is gone with its modules; its root is dropped with the element below.
  }
  const old = document.getElementById("root") as HTMLElement;
  const container = document.createElement("div");
  container.id = "root";
  old.replaceWith(container);
  page.__kolamRoot = { root: createRoot(container), createRoot };
}
page.__kolamRoot.root.render(<App />);
`;

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Preview</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
`;

/** The files the bundler gets: the sandbox's own, plus the hidden entry, page and settings. */
export function previewFiles(sandbox: Sandbox, options: PreviewOptions): BundlerFiles {
  const files: BundlerFiles = {};
  for (const [file, code] of Object.entries(sandbox.files)) {
    if (file === "globals.css" || file === "kolam.json") continue;
    files[`/${file}`] = { code };
  }
  const packages = ["react", "react-dom", ...itemPackages(options.items, sandbox.primitives)];
  // Exact versions, as a range would take in a package's next release the day it comes out, before
  // anything here was tried with it.
  const dependencies = Object.fromEntries(
    [...new Set(packages)].map((name) => [name, exactVersion(name, options.versions) ?? "latest"]),
  );
  files[`${previewFolder}/index.tsx`] = { code: entry };
  files[`${previewFolder}/settings.ts`] = {
    code: `export const mode = ${JSON.stringify(options.mode)};\nexport const styles = ${JSON.stringify(
      browserStylesheet(sandbox.files["globals.css"] ?? ""),
    )};\n`,
  };
  files["/public/index.html"] = { code: html };
  files["/package.json"] = {
    code: JSON.stringify({ main: `${previewFolder}/index.tsx`, dependencies }, null, 2),
  };
  files["/tsconfig.json"] = {
    code: JSON.stringify(
      { compilerOptions: { jsx: "react-jsx", baseUrl: ".", paths: { "@/*": ["./*"] } } },
      null,
      2,
    ),
  };
  return files;
}

/**
 * An error as the person should read it. The bundler sometimes reports a compile error wrapped in
 * the TypeError it hit while annotating it; the original error's name and text are shown instead.
 */
export function readableError(title: string, message: string): { title: string; message: string } {
  const wrapped =
    /^Cannot assign to read only property 'message' of object '(\w*Error): ([\s\S]*)'$/.exec(
      message,
    );
  if (!wrapped) return { title, message };
  return {
    title: wrapped[1] as string,
    message: (wrapped[2] as string).replace(/^\/[\w./-]+: /, ""),
  };
}
