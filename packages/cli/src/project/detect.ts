import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { KolamError, readTsconfigPaths } from "@kolamui/registry";

export type FrameworkId = "next" | "vite" | "react-router";
export type PackageManager = "pnpm" | "npm" | "yarn" | "bun";

export interface Framework {
  id: FrameworkId;
  /** How the check line names it, such as "Next.js 16 (App Router)". */
  label: string;
  /** React Router framework mode can't take templates (D-096). */
  templates: boolean;
}

export interface ProjectInfo {
  framework: Framework | null;
  /** Major version of React, or null when React isn't a dependency. */
  react: number | null;
  typescript: boolean;
  /** Major.minor of Tailwind CSS, such as "4.1", or null when it isn't a dependency. */
  tailwind: string | null;
  /** The CSS file that imports Tailwind, relative to the project, or null when none was found. */
  css: string | null;
  /** The tsconfig path alias for the source folder, such as `{ prefix: "@", target: "./src" }`. */
  alias: { prefix: string; target: string } | null;
  /** True when components may be React Server Components (Next.js App Router). */
  rsc: boolean;
  packageManager: PackageManager;
}

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

async function exists(file: string): Promise<boolean> {
  try {
    await stat(file);
    return true;
  } catch {
    return false;
  }
}

async function readJson<T>(file: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as T;
  } catch {
    return null;
  }
}

/** The installed version of a package, else the lowest version its range allows. */
async function versionOf(
  root: string,
  name: string,
  range: string | undefined,
): Promise<string | null> {
  const installed = await readJson<{ version: string }>(
    path.join(root, "node_modules", name, "package.json"),
  );
  if (installed?.version) return installed.version;
  const match = range && /(\d+)(?:\.(\d+))?(?:\.(\d+))?/.exec(range);
  return match ? `${match[1]}.${match[2] ?? 0}.${match[3] ?? 0}` : null;
}

const major = (version: string | null) => (version ? Number(version.split(".")[0]) : null);

const cssCandidates: Record<FrameworkId | "other", string[]> = {
  next: ["app/globals.css", "src/app/globals.css", "styles/globals.css", "src/styles/globals.css"],
  vite: ["src/index.css", "src/main.css", "src/styles.css", "src/App.css", "src/app.css"],
  "react-router": ["app/app.css", "app/root.css", "src/index.css"],
  other: ["src/index.css", "src/styles.css", "app/globals.css"],
};

const importsTailwind = (css: string) => /@import\s+["']tailwindcss["']/.test(css);

/** Finds the CSS file that imports Tailwind: the usual places first, then a short search. */
async function findTailwindCss(
  root: string,
  framework: FrameworkId | "other",
): Promise<string | null> {
  for (const candidate of cssCandidates[framework]) {
    const file = path.join(root, candidate);
    if ((await exists(file)) && importsTailwind(await readFile(file, "utf8"))) return candidate;
  }
  for (const dir of ["app", "src", "styles"]) {
    const found = await searchCss(root, dir, 3);
    if (found) return found;
  }
  return null;
}

async function searchCss(root: string, dir: string, depth: number): Promise<string | null> {
  if (depth < 0) return null;
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(path.join(root, dir), { withFileTypes: true });
  } catch {
    return null;
  }
  for (const entry of entries) {
    const relative = path.posix.join(dir, entry.name);
    if (entry.isFile() && entry.name.endsWith(".css")) {
      if (importsTailwind(await readFile(path.join(root, relative), "utf8"))) return relative;
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory() && !entry.name.startsWith(".") && entry.name !== "node_modules") {
      const found = await searchCss(root, path.posix.join(dir, entry.name), depth - 1);
      if (found) return found;
    }
  }
  return null;
}

/** The package manager of the nearest lockfile, else npm. */
export async function detectPackageManager(root: string): Promise<PackageManager> {
  return (await findLockfile(root)) ?? "npm";
}

/** The package manager of the nearest lockfile, when there is one. */
export async function findLockfile(root: string): Promise<PackageManager | undefined> {
  // The nearest lockfile wins, so a package inside a workspace uses the workspace's manager.
  let dir = root;
  for (;;) {
    if (await exists(path.join(dir, "pnpm-lock.yaml"))) return "pnpm";
    if ((await exists(path.join(dir, "bun.lock"))) || (await exists(path.join(dir, "bun.lockb"))))
      return "bun";
    if (await exists(path.join(dir, "yarn.lock"))) return "yarn";
    if (await exists(path.join(dir, "package-lock.json"))) return "npm";
    const parent = path.dirname(dir);
    if (parent === dir) return undefined;
    dir = parent;
  }
}

/** Reads package.json, tsconfig.json and the CSS files to describe the project. Runs offline. */
export async function detectProject(root: string): Promise<ProjectInfo> {
  const pkg = await readJson<PackageJson>(path.join(root, "package.json"));
  if (!pkg) {
    throw new KolamError(
      "E_UNSUPPORTED_SETUP",
      "There's no package.json here. Run kolam in your app's folder, or pass --cwd.",
    );
  }
  const deps = { ...pkg.devDependencies, ...pkg.dependencies };
  const has = (name: string) => deps[name] !== undefined;
  const v = (name: string) => versionOf(root, name, deps[name]);

  let framework: Framework | null = null;
  let rsc = false;
  if (has("next")) {
    const appRouter =
      (await exists(path.join(root, "app"))) || (await exists(path.join(root, "src/app")));
    framework = {
      id: "next",
      label:
        `Next.js ${major(await v("next")) ?? ""} (${appRouter ? "App Router" : "Pages Router"})`.replace(
          "  ",
          " ",
        ),
      templates: appRouter,
    };
    rsc = appRouter;
  } else if (has("@react-router/dev")) {
    framework = {
      id: "react-router",
      label: `React Router ${major(await v("react-router")) ?? 7} (framework mode)`,
      templates: false,
    };
  } else if (has("vite")) {
    framework = {
      id: "vite",
      label:
        has("react-router") || has("react-router-dom") ? "Vite + React Router" : "Vite + React",
      templates: has("react-router") || has("react-router-dom"),
    };
  }

  const tailwindVersion = has("tailwindcss") ? await v("tailwindcss") : null;
  const tailwind = tailwindVersion ? tailwindVersion.split(".").slice(0, 2).join(".") : null;
  const typescript = await exists(path.join(root, "tsconfig.json"));

  let alias: ProjectInfo["alias"] = null;
  if (typescript) {
    const paths = await readTsconfigPaths(root);
    for (const [pattern, targets] of Object.entries(paths)) {
      const target = targets[0];
      // A target of `*` is the project root (`"@/*": ["./*"]`).
      if (pattern.endsWith("/*") && (target === "*" || target?.endsWith("/*"))) {
        alias = { prefix: pattern.slice(0, -2), target: target.slice(0, -2) || "." };
        break;
      }
    }
  }

  return {
    framework,
    react: has("react") ? major(await v("react")) : null,
    typescript,
    tailwind,
    css: tailwind ? await findTailwindCss(root, framework?.id ?? "other") : null,
    alias,
    rsc,
    packageManager: await detectPackageManager(root),
  };
}

/**
 * Stops with E_UNSUPPORTED_SETUP unless the project is TypeScript with React 19 and Tailwind 4,
 * naming only what is missing.
 */
export function assertSupported(project: ProjectInfo): void {
  if (!project.typescript) {
    throw new KolamError("E_UNSUPPORTED_SETUP", "Kolam needs a TypeScript project.");
  }
  const missing: string[] = [];
  if (project.react === null || project.react < 19) missing.push("React 19");
  const tailwindMajor = project.tailwind ? Number(project.tailwind.split(".")[0]) : null;
  if (tailwindMajor === null || tailwindMajor < 4) missing.push("Tailwind 4");
  if (missing.length > 0) {
    throw new KolamError(
      "E_UNSUPPORTED_SETUP",
      `Kolam needs ${missing.join(" and ")}. Run kolam doctor to see what’s missing.`,
    );
  }
}
