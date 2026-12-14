import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { KolamError, readTsconfigPaths } from "@kolamui/registry";
import { isThemeTokens, type KolamJson, type RegistryManifest } from "@kolamui/schema";
import { generateScopedThemeBlock, tokens } from "@kolamui/tokens";
import { templatesDir } from "../templates";

/** The packages the preview site runs on, resolved from the registry project. */
const previewPackages = ["vite", "@vitejs/plugin-react", "@tailwindcss/vite"];

export interface PreviewOptions {
  root: string;
  manifest: RegistryManifest;
  config: KolamJson | undefined;
  port: number;
  /** Open the browser (interactive `kolam dev`). */
  open?: boolean;
  /** Folder name under `.kolam/`, so two previews (Base UI and Radix) can run side by side. */
  name?: string;
  /** File contents served in place of files on disk (the Radix variants), by absolute path. */
  overrides?: Record<string, string>;
}

export interface PreviewServer {
  url: string;
  port: number;
  process: ChildProcess;
  close(): Promise<void>;
}

/** True when nothing listens on the port. */
function portFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, "127.0.0.1", () => server.close(() => resolve(true)));
  });
}

/** The first free port from `start` on. */
export async function freePort(start: number): Promise<number> {
  for (let port = start; port < start + 100; port++) {
    if (await portFree(port)) return port;
  }
  throw new KolamError("E_VALIDATION", `Ports ${start} to ${start + 99} are busy. Pass --port.`);
}

/** The folder of an installed package, looking in node_modules from `root` upwards. */
export function packageFolder(root: string, name: string): string | undefined {
  let dir = path.resolve(root);
  for (;;) {
    const candidate = path.join(dir, "node_modules", name);
    if (existsSync(path.join(candidate, "package.json"))) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/** The Vite binary of the registry project; E_VALIDATION naming what to install when it's missing. */
function viteBin(root: string): string {
  const missing = previewPackages.filter((name) => !packageFolder(root, name));
  if (missing.length > 0) {
    throw new KolamError(
      "E_VALIDATION",
      `The preview needs ${missing.join(", ")} in this project. Run npm install -D ${missing.join(" ")}.`,
    );
  }
  const folder = packageFolder(root, "vite") as string;
  const manifest = JSON.parse(readFileSync(path.join(folder, "package.json"), "utf8")) as {
    bin?: string | Record<string, string>;
  };
  const bin = typeof manifest.bin === "string" ? manifest.bin : manifest.bin?.vite;
  return path.join(folder, bin ?? "bin/vite.js");
}

/** CSS for a theme item: its tokens inside `[data-theme="<name>"]`, light and dark. */
export function themeItemCss(
  name: string,
  values: { light: Record<string, string>; dark?: Record<string, string> },
): string {
  const scope = `[data-theme="${name}"]`;
  const declarations = (set: Record<string, string>) =>
    Object.entries(set).map(
      ([key, value]) => `  ${key.startsWith("--") ? key : `--${key}`}: ${value};`,
    );
  const lines = [`${scope} {`, ...declarations(values.light), "}"];
  if (values.dark) {
    lines.push(
      `${scope}[data-mode="dark"],`,
      `${scope} [data-mode="dark"] {`,
      ...declarations(values.dark),
      "}",
    );
  }
  return `${lines.join("\n")}\n`;
}

/** The themes the preview offers: the free built-in themes, then the registry's theme items. */
export function previewThemes(manifest: RegistryManifest): { id: string; title: string }[] {
  const builtIn = tokens.themes.builtIn
    .filter((theme) => theme.tier === "free")
    .map((theme) => ({ id: theme.id, title: theme.name }));
  const items = manifest.items
    .filter((item) => item.kind === "theme" && item.tokens)
    .map((item) => ({ id: item.name, title: item.title }));
  return [...builtIn, ...items];
}

/**
 * Writes the preview app into `.kolam/<name>/`: an HTML page, the entry that loads every
 * `previews/*.preview.tsx`, the theme CSS and a Vite config that resolves the project's aliases.
 */
export async function writePreviewApp(options: PreviewOptions): Promise<string> {
  const { root, manifest, config } = options;
  const folder = path.join(root, ".kolam", options.name ?? "preview");
  await mkdir(folder, { recursive: true });
  await copyFile(path.join(templatesDir(), "preview/app.tsx"), path.join(folder, "app.tsx"));
  const themes = previewThemes(manifest);
  const builtInCss = tokens.themes.builtIn
    .filter((theme) => theme.tier === "free")
    .map((theme) => generateScopedThemeBlock(tokens, theme.id));
  const itemCss = manifest.items.flatMap((item) =>
    item.kind === "theme" && item.tokens && isThemeTokens(item.tokens)
      ? [themeItemCss(item.name, item.tokens)]
      : [],
  );
  await writeFile(path.join(folder, "themes.css"), [...builtInCss, ...itemCss].join("\n"));
  const relativeFolder = path.relative(root, folder).split(path.sep).join("/");
  const css = config?.tailwind.css ? `import "/${config.tailwind.css}";\n` : "";
  const items = manifest.items.map((item) => ({ name: item.name, title: item.title }));
  await writeFile(
    path.join(folder, "main.tsx"),
    [
      css,
      'import "./themes.css";',
      'import { createRoot } from "react-dom/client";',
      'import { PreviewApp } from "./app";',
      "",
      'const previews = import.meta.glob("/previews/*.preview.tsx", { eager: true });',
      "",
      'const root = document.getElementById("root");',
      "if (root) {",
      "  createRoot(root).render(",
      "    <PreviewApp",
      `      registry={${JSON.stringify(manifest.name)}}`,
      "      previews={previews as never}",
      `      items={${JSON.stringify(items)}}`,
      `      themes={${JSON.stringify(themes)}}`,
      `      defaultTheme={${JSON.stringify(config?.theme && !config.theme.includes(":") ? config.theme : "kolam")}}`,
      "    />,",
      "  );",
      "}",
      "",
    ].join("\n"),
  );
  await writeFile(
    path.join(folder, "index.html"),
    [
      "<!doctype html>",
      '<html lang="en">',
      "  <head>",
      '    <meta charset="UTF-8" />',
      '    <meta name="viewport" content="width=device-width, initial-scale=1.0" />',
      `    <title>${manifest.name} previews</title>`,
      "  </head>",
      "  <body>",
      '    <div id="root"></div>',
      `    <script type="module" src="/${relativeFolder}/main.tsx"></script>`,
      "  </body>",
      "</html>",
      "",
    ].join("\n"),
  );
  const paths = await readTsconfigPaths(root);
  // tsconfig paths, fallbacks included: a registry project resolves `@/hooks/*` to hooks/ or to
  // registry/hooks/, so item files import each other the way they will once installed.
  const aliases = Object.entries(paths).flatMap(([pattern, targets]) => {
    if (!pattern.endsWith("/*")) return [];
    const folders = targets
      .filter((target) => target.endsWith("/*"))
      .map((target) => `${path.resolve(root, target.slice(0, -1))}/`);
    return folders.length > 0 ? [[pattern.slice(0, -1), folders]] : [];
  });
  await writeFile(
    path.join(folder, "settings.json"),
    JSON.stringify({
      root,
      page: `/${relativeFolder}/index.html`,
      cacheDir: path.join(folder, "vite-cache"),
      port: options.port,
      open: Boolean(options.open),
      aliases,
      overrides: options.overrides ?? {},
    }),
  );
  await writeFile(path.join(folder, "vite.config.mjs"), viteConfig);
  return folder;
}

const viteConfig = `// Written by kolam dev. Changes are replaced on the next run.
import { readFileSync, realpathSync, statSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

const settings = JSON.parse(readFileSync(new URL("./settings.json", import.meta.url), "utf8"));
const extensions = ["", ".tsx", ".ts", ".jsx", ".js", "/index.tsx", "/index.ts"];
const isFile = (file) => {
  try {
    return statSync(file).isFile();
  } catch {
    return false;
  }
};

export default {
  root: settings.root,
  appType: "mpa",
  clearScreen: false,
  logLevel: "warn",
  plugins: [
    {
      name: "kolam-preview",
      enforce: "pre",
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url === "/" || req.url?.startsWith("/?")) req.url = settings.page;
          next();
        });
      },
      resolveId(source) {
        for (const [prefix, folders] of settings.aliases) {
          if (!source.startsWith(prefix)) continue;
          for (const folder of folders) {
            for (const extension of extensions) {
              const file = folder + source.slice(prefix.length) + extension;
              if (isFile(file)) return file;
            }
          }
        }
        return null;
      },
      load(id) {
        const file = id.split("?")[0];
        if (Object.hasOwn(settings.overrides, file)) return settings.overrides[file];
        // The native call, as the overrides were keyed: on Windows only it expands short names
        // such as RUNNER~1.
        const real = isFile(file) ? realpathSync.native(file) : file;
        if (Object.hasOwn(settings.overrides, real)) return settings.overrides[real];
        return undefined;
      },
    },
    react(),
    tailwindcss(),
  ],
  resolve: { dedupe: ["react", "react-dom"] },
  // Each preview keeps its own dependency cache, so two previews never rebuild each other's.
  cacheDir: settings.cacheDir,
  optimizeDeps: { entries: [settings.page.slice(1)] },
  server: {
    host: "127.0.0.1",
    port: settings.port,
    strictPort: true,
    open: settings.open ? "/" : false,
    fs: { strict: false },
    watch: { ignored: ["**/.kolam/**", "**/public/r/**", "**/node_modules/**"] },
  },
};
`;

/** Polls the server until it answers, or fails after `timeoutMs`. */
async function waitForServer(url: string, child: ChildProcess, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  let exited = false;
  child.once("exit", () => {
    exited = true;
  });
  while (Date.now() < deadline) {
    if (exited) break;
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (response.ok) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }
  child.kill();
  throw new KolamError(
    "E_VALIDATION",
    "The preview server didn't start. Run kolam dev to see why.",
  );
}

/** Writes the preview app and starts Vite for it on the given port. */
export async function startPreview(
  options: PreviewOptions & { log?: (text: string) => void },
): Promise<PreviewServer> {
  const bin = viteBin(options.root);
  const folder = await writePreviewApp(options);
  const child = spawn(process.execPath, [bin, "--config", path.join(folder, "vite.config.mjs")], {
    cwd: options.root,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "0" },
  });
  const log = options.log;
  child.stdout?.on("data", (chunk: Buffer) => log?.(chunk.toString()));
  child.stderr?.on("data", (chunk: Buffer) => log?.(chunk.toString()));
  const url = `http://localhost:${options.port}`;
  await waitForServer(`http://127.0.0.1:${options.port}/`, child, 60_000);
  return {
    url,
    port: options.port,
    process: child,
    close: () =>
      new Promise<void>((resolve) => {
        if (child.exitCode !== null) return resolve();
        child.once("exit", () => resolve());
        child.kill();
      }),
  };
}

/** Reads a preview file's states without running it, for docs and check summaries. */
export async function previewStates(root: string, item: string): Promise<string[]> {
  const text = await readFile(path.join(root, "previews", `${item}.preview.tsx`), "utf8").catch(
    () => "",
  );
  const states = /states\s*:\s*\{([\s\S]*?)\n\s*\}/.exec(text)?.[1] ?? "";
  return [...states.matchAll(/^\s*["']?([\w-]+)["']?\s*:/gm)].map((match) => match[1] as string);
}
