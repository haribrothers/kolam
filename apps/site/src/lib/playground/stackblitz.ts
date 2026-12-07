import {
  fontImports,
  itemPackages,
  type PlaygroundItem,
  type Sandbox,
  sandboxName,
} from "./sandbox.ts";

/**
 * A sandbox as a Vite + React project StackBlitz can run: the sandbox's files at the project root
 * as they are, a package.json with every package they need, and the few files Vite needs to start
 * (index.html, the entry that mounts App, the Vite config with Tailwind and the `@/` alias).
 */

export interface StackBlitzProject {
  title: string;
  description: string;
  template: "node";
  files: Record<string, string>;
}

const indexHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${sandboxName}</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/main.tsx"></script>
  </body>
</html>
`;

const main = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./globals.css";

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
`;

const viteConfig = `import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./", import.meta.url)) } },
});
`;

const tsconfig = `${JSON.stringify(
  {
    compilerOptions: {
      target: "ES2022",
      module: "ESNext",
      moduleResolution: "bundler",
      jsx: "react-jsx",
      strict: true,
      skipLibCheck: true,
      noEmit: true,
      baseUrl: ".",
      paths: { "@/*": ["./*"] },
    },
  },
  null,
  2,
)}\n`;

/** The package.json of the exported project. */
export function projectPackageJson(
  sandbox: Sandbox,
  items: readonly PlaygroundItem[],
  versions: Readonly<Record<string, string>>,
): string {
  const version = (name: string) => versions[name] ?? "latest";
  const fonts = fontImports(sandbox.files["globals.css"] ?? "").map((specifier) =>
    specifier.split("/").slice(0, 2).join("/"),
  );
  const runtime = [
    "react",
    "react-dom",
    ...itemPackages(items, sandbox.primitives),
    ...new Set(fonts),
  ];
  const tooling = [
    "@tailwindcss/vite",
    "@types/react",
    "@types/react-dom",
    "@vitejs/plugin-react",
    "tailwindcss",
    "typescript",
    "vite",
  ];
  const entries = (names: readonly string[]) =>
    Object.fromEntries([...new Set(names)].sort().map((name) => [name, version(name)]));
  return `${JSON.stringify(
    {
      name: sandboxName,
      private: true,
      type: "module",
      scripts: { dev: "vite", build: "vite build", preview: "vite preview" },
      dependencies: entries(runtime),
      devDependencies: entries(tooling),
    },
    null,
    2,
  )}\n`;
}

export function stackBlitzProject(
  sandbox: Sandbox,
  items: readonly PlaygroundItem[],
  versions: Readonly<Record<string, string>>,
): StackBlitzProject {
  return {
    title: sandboxName,
    description: "A Kolam UI sandbox from the playground",
    template: "node",
    files: {
      ...sandbox.files,
      "package.json": projectPackageJson(sandbox, items, versions),
      "index.html": indexHtml,
      "main.tsx": main,
      "vite.config.ts": viteConfig,
      "tsconfig.json": tsconfig,
    },
  };
}
