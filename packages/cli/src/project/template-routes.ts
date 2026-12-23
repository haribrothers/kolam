import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  readTemplateProject,
  readTsconfigPaths,
  routesFile,
  templateRoutes,
  templateVitePlugins,
} from "@kolamui/registry";
import type { KolamJson } from "@kolamui/schema";
import type { Resolved } from "../install";

/** What a run does to a Vite project's `src/routes.tsx`. */
export interface RoutesPlan {
  path: string;
  status: "written" | "merged" | "unchanged" | "skipped";
  /** The whole file afterwards, when it changes. */
  content?: string;
  /** The templates' addresses it gains. */
  added: string[];
  /** Addresses it already had, left as they are. */
  skipped: string[];
  /** Routes to add by hand, when the file has no list Kolam can add to. */
  byHand?: string;
  /** The templates the routes belong to. */
  entries: Resolved[];
}

/**
 * Plans the route objects of a run's templates: into the project's `src/routes.tsx`, or as a new
 * one. Undefined when nothing in the run has any, as in a Next.js project.
 */
export async function planRoutes(
  root: string,
  config: KolamJson,
  resolved: Resolved[],
): Promise<RoutesPlan | undefined> {
  const entries = resolved.filter((entry) => entry.item.kind === "template");
  if (entries.length === 0) return undefined;
  if ((await readTemplateProject(root)).framework !== "vite") return undefined;
  const file = path.join(root, routesFile);
  const before = await readFile(file, "utf8").catch(() => null);
  let content = before;
  const plan: RoutesPlan = {
    path: routesFile,
    status: "unchanged",
    added: [],
    skipped: [],
    entries: [],
  };
  // The TypeScript parser is large, so only a run that edits routes loads it.
  const { listedRoutes, mergeRoutes, routeImportResolver } = await import("./routes-file");
  const resolve = routeImportResolver(await readTsconfigPaths(root));
  for (const entry of entries) {
    const routes = templateRoutes(entry.item, config);
    if (routes === undefined) continue;
    plan.entries.push(entry);
    if (content === null) {
      content = routes;
      plan.added.push(...listedRoutes(routes));
      continue;
    }
    const merged = mergeRoutes(content, routes, resolve);
    if (merged.code === undefined) {
      plan.byHand = [plan.byHand, merged.byHand].filter(Boolean).join("\n\n");
      continue;
    }
    content = merged.code;
    plan.added.push(...merged.added);
    plan.skipped.push(...merged.skipped);
  }
  if (plan.entries.length === 0) return undefined;
  if (content !== null && content !== before) {
    plan.content = content;
    plan.status = before === null ? "written" : "merged";
  } else if (plan.byHand || plan.skipped.length > 0) {
    plan.status = "skipped";
  }
  return plan;
}

/** What a run does to a project's Vite config. */
export interface PluginsPlan {
  path: string;
  status: "merged" | "unchanged" | "skipped";
  /** The whole file afterwards, when it changes. */
  content?: string;
  /** The plugins it gains, by their name in the file. */
  added: string[];
  /** The lines to add by hand, when Kolam can't tell where they go. */
  byHand?: string;
  /** The templates that need them. */
  entries: Resolved[];
}

const viteConfigs = ["ts", "mts", "js", "mjs"].map((ending) => `vite.config.${ending}`);

/**
 * Plans the Vite plugins of a run's templates, such as the one that reads a blog's posts. Undefined
 * when no template needs one, or the project isn't a Vite app.
 */
export async function planPlugins(
  root: string,
  config: KolamJson,
  resolved: Resolved[],
): Promise<PluginsPlan | undefined> {
  const paths = await readTsconfigPaths(root);
  const needed = resolved.map((entry) => ({
    entry,
    plugins: templateVitePlugins(entry.item, config, paths),
  }));
  const entries = needed.filter((one) => one.plugins.length > 0).map((one) => one.entry);
  if (entries.length === 0) return undefined;
  if ((await readTemplateProject(root)).framework !== "vite") return undefined;
  let file = viteConfigs[0] as string;
  let before: string | undefined;
  for (const name of viteConfigs) {
    before = await readFile(path.join(root, name), "utf8").catch(() => undefined);
    if (before === undefined) continue;
    file = name;
    break;
  }
  const { mergeVitePlugins } = await import("./vite-config");
  const merged = mergeVitePlugins(
    before ?? "",
    needed.flatMap((one) => one.plugins),
  );
  if (merged.code === undefined) {
    return { path: file, status: "skipped", added: [], byHand: merged.byHand, entries };
  }
  const { code: content, added } = merged;
  return added.length > 0
    ? { path: file, status: "merged", content, added, entries }
    : { path: file, status: "unchanged", added, entries };
}
