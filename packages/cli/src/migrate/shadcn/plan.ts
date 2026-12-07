import { execFile } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { aliasToDirectory, stripJsonComments } from "@kolamui/registry";
import { resolveSpecifier } from "./codemod";
import { planVariables, readShadcnTheme, type VariablePlan } from "./css";
import { componentHash, similarity } from "./hash";
import { type MappedComponent, propsDiffer, type ShadcnMap } from "./map";

/** components.json, as shadcn/ui writes it. */
export interface ComponentsJson {
  style?: string;
  rsc?: boolean;
  tsx?: boolean;
  tailwind?: { config?: string; css?: string; baseColor?: string; prefix?: string };
  aliases?: { components?: string; utils?: string; ui?: string; lib?: string; hooks?: string };
  iconLibrary?: string;
}

export async function readComponentsJson(root: string): Promise<ComponentsJson | null> {
  try {
    return JSON.parse(
      stripJsonComments(await readFile(path.join(root, "components.json"), "utf8")),
    ) as ComponentsJson;
  } catch {
    return null;
  }
}

export type GitState = "clean" | "dirty" | "none";

/** Whether the project is in git and has uncommitted changes. */
export function gitState(root: string): Promise<GitState> {
  return new Promise((resolve) => {
    execFile("git", ["status", "--porcelain"], { cwd: root }, (error, stdout) => {
      if (error) resolve("none");
      else resolve(stdout.trim() === "" ? "clean" : "dirty");
    });
  });
}

export type FileState = "unchanged" | "edited" | "unknown";
export type Action = "replace" | "keep" | "review";

/** A shadcn/ui component with a Kolam match. */
export interface ComponentRow {
  /** The file, relative to the project. */
  file: string;
  /** The shadcn/ui component name. */
  name: string;
  kolam: string;
  state: FileState;
  propsDiffer: boolean;
  /** What the person picks when they take the default. */
  default: Action;
  entry: MappedComponent;
}

export interface MigrationPlan {
  ui: string;
  matched: ComponentRow[];
  /** shadcn/ui components Kolam has no item for yet. */
  unmatched: string[];
  /** Files in the ui folder that aren't shadcn/ui components. */
  foreign: string[];
  variables: VariablePlan;
  /** Files the migration would write, change or delete with the default choices. */
  files: string[];
  /** Files from shadcn/ui blocks, which stay as they are. */
  blocks: string[];
}

/** How a component file compares with the published versions in the table. */
export function fileState(source: string, entry: MappedComponent): FileState {
  if (entry.hashes?.includes(componentHash(source))) return "unchanged";
  const known = entry.lines?.split(" ").filter(Boolean) ?? [];
  return similarity(source, known) >= 0.5 ? "edited" : "unknown";
}

/** The default choice: Replace unchanged files, Keep edited ones, Review when props differ. */
export function defaultAction(state: FileState, differs: boolean): Action {
  if (differs) return "review";
  return state === "unchanged" ? "replace" : "keep";
}

const skipped = new Set([
  "node_modules",
  ".git",
  ".next",
  ".kolam",
  "dist",
  "build",
  "out",
  "coverage",
]);

/** Every TypeScript and JavaScript source file in the project, relative to it. */
export async function sourceFiles(root: string, dir = ""): Promise<string[]> {
  let entries: import("node:fs").Dirent[];
  try {
    entries = await readdir(path.join(root, dir), { withFileTypes: true });
  } catch {
    return [];
  }
  const files: string[] = [];
  for (const entry of entries) {
    if (skipped.has(entry.name) || entry.name.startsWith(".")) continue;
    const relative = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...(await sourceFiles(root, relative)));
    else if (/\.(?:[cm]?[jt]sx?)$/.test(entry.name) && !entry.name.endsWith(".d.ts"))
      files.push(relative);
  }
  return files;
}

/** File names that shadcn/ui blocks (dashboard-01, login-03, sidebar-07…) add next to the ui folder. */
const blockFiles =
  /^(?:app-sidebar|nav-(?:main|projects|secondary|user|documents|actions|favorites|workspaces)|team-switcher|section-cards|site-header|chart-area-interactive|data-table|login-form|signup-form|otp-form|search-form|version-switcher|sidebar-opt-in-form|calendars|date-picker)\.tsx$/;

const importPath = /(?:\bfrom\s+|\bimport\s*\(\s*)["']([^"']+)["']/g;

export interface PlanInput {
  root: string;
  componentsJson: ComponentsJson;
  paths: Record<string, string[]>;
  css: { path: string; text: string };
  map: ShadcnMap;
  /** The app uses next-themes, so theme-provider is added and its attribute switched. */
  nextThemes?: boolean;
}

/** The folder components.json's ui alias points at, relative to the project. */
export function uiDirectory(
  componentsJson: ComponentsJson,
  paths: Record<string, string[]>,
): string {
  const alias =
    componentsJson.aliases?.ui ?? `${componentsJson.aliases?.components ?? "@/components"}/ui`;
  return aliasToDirectory(alias, paths).replace(/^\.\//, "");
}

/** Reads the project and works out what the migration would change. Writes nothing. */
export async function buildPlan(input: PlanInput): Promise<MigrationPlan> {
  const { root, componentsJson, paths, map } = input;
  const ui = uiDirectory(componentsJson, paths);
  const matched: ComponentRow[] = [];
  const unmatched: string[] = [];
  const foreign: string[] = [];
  let names: string[] = [];
  try {
    names = (await readdir(path.join(root, ui)))
      .filter((n) => /\.(?:tsx|ts|jsx|js)$/.test(n) && !n.endsWith(".d.ts"))
      .sort();
  } catch {
    names = [];
  }
  for (const fileName of names) {
    const file = path.posix.join(ui, fileName);
    const name = fileName.replace(/\.[jt]sx?$/, "");
    const entry = map.components[name];
    if (!entry) {
      foreign.push(file);
      continue;
    }
    if (!entry.kolam) {
      unmatched.push(file);
      continue;
    }
    const state = fileState(await readFile(path.join(root, file), "utf8"), entry);
    const differs = propsDiffer(entry);
    matched.push({
      file,
      name,
      kolam: entry.kolam,
      state,
      propsDiffer: differs,
      default: defaultAction(state, differs),
      entry,
    });
  }

  const variables = planVariables(readShadcnTheme(input.css.text), map.variables);

  // With the default choices: replaced files, renamed ones' new paths and files importing them.
  const files = new Set<string>([input.css.path, "kolam.json", "kolam.lock", "kolam-migration.md"]);
  const replaced = matched.filter((row) => row.default === "replace");
  const moved = new Map<string, string>();
  for (const row of replaced) {
    files.add(row.file);
    if (row.kolam !== row.name) {
      const to = path.posix.join(ui, `${row.kolam}.tsx`);
      files.add(to);
      moved.set(row.file.replace(/\.[jt]sx?$/, ""), to);
    }
  }
  if (input.nextThemes) files.add(path.posix.join(ui, "theme-provider.tsx"));
  const packages = new Set(replaced.flatMap((row) => row.entry.packageImports ?? []));
  const sources = await sourceFiles(root);
  const blocks: string[] = [];
  for (const file of sources) {
    if (blockFiles.test(path.posix.basename(file)) && !file.startsWith(`${ui}/`)) blocks.push(file);
    if (moved.size === 0 && packages.size === 0 && !input.nextThemes) continue;
    const text = await readFile(path.join(root, file), "utf8");
    if (input.nextThemes && /\battribute=["']class["']/.test(text)) {
      files.add(file);
      continue;
    }
    for (const match of text.matchAll(importPath)) {
      const spec = match[1] as string;
      const target = resolveSpecifier(spec, file, paths);
      if ((target && moved.has(target)) || packages.has(spec)) {
        files.add(file);
        break;
      }
    }
  }
  return {
    ui,
    matched,
    unmatched,
    foreign,
    variables,
    files: [...files].sort(),
    blocks: blocks.sort(),
  };
}
