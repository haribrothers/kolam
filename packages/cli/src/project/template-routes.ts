import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  readTemplateProject,
  readTsconfigPaths,
  routesFile,
  templateRoutes,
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
